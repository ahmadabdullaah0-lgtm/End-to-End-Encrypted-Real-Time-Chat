package com.example.securechat.service;

import com.example.securechat.dto.message.ChatMessageRequest;
import com.example.securechat.dto.message.ChatParticipantResponse;
import com.example.securechat.dto.message.EncryptedMessageResponse;
import com.example.securechat.exception.BadRequestException;
import com.example.securechat.model.Message;
import com.example.securechat.model.MessageStatus;
import com.example.securechat.model.User;
import com.example.securechat.repository.MessageRepository;
import com.example.securechat.repository.UserPublicKeyRepository;
import java.time.Instant;
import java.util.List;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ChatMessageService {

    private final MessageRepository messageRepository;
    private final UserService userService;
    private final UserPublicKeyRepository userPublicKeyRepository;
    private final PresenceService presenceService;
    private final SimpMessagingTemplate messagingTemplate;

    public ChatMessageService(
            MessageRepository messageRepository,
            UserService userService,
            UserPublicKeyRepository userPublicKeyRepository,
            PresenceService presenceService,
            SimpMessagingTemplate messagingTemplate
    ) {
        this.messageRepository = messageRepository;
        this.userService = userService;
        this.userPublicKeyRepository = userPublicKeyRepository;
        this.presenceService = presenceService;
        this.messagingTemplate = messagingTemplate;
    }

    @Transactional
    public EncryptedMessageResponse sendEncryptedMessage(String senderUsername, ChatMessageRequest request) {
        User sender = userService.getByUsername(senderUsername);
        User recipient = userService.getById(request.recipientId());

        if (sender.getId().equals(recipient.getId())) {
            throw new BadRequestException("You cannot send a message to yourself");
        }

        if (!userPublicKeyRepository.existsByUserId(sender.getId())) {
            throw new BadRequestException("Sender has not uploaded a public key yet");
        }

        if (!userPublicKeyRepository.existsByUserId(recipient.getId())) {
            throw new BadRequestException("Recipient has not uploaded a public key yet");
        }

        Message message = new Message();
        message.setSender(sender);
        message.setRecipient(recipient);
        message.setCipherText(request.cipherText().trim());
        message.setIv(request.iv().trim());
        message.setEncryptedAesKeyForSender(request.encryptedAesKeyForSender().trim());
        message.setEncryptedAesKeyForRecipient(request.encryptedAesKeyForRecipient().trim());

        boolean recipientOnline = presenceService.isOnline(recipient.getUsername());
        message.setStatus(recipientOnline ? MessageStatus.DELIVERED : MessageStatus.STORED);
        if (recipientOnline) {
            message.setDeliveredAt(Instant.now());
        }

        Message savedMessage = messageRepository.save(message);
        EncryptedMessageResponse response = toResponse(savedMessage);

        if (recipientOnline) {
            messagingTemplate.convertAndSendToUser(recipient.getUsername(), "/queue/messages", response);
        }
        messagingTemplate.convertAndSendToUser(sender.getUsername(), "/queue/messages", response);

        return response;
    }

    @Transactional(readOnly = true)
    public List<EncryptedMessageResponse> getConversation(Long currentUserId, Long otherUserId) {
        userService.getById(otherUserId);
        return messageRepository.findConversation(currentUserId, otherUserId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public void deliverPendingMessages(String recipientUsername) {
        User recipient = userService.getByUsername(recipientUsername);
        List<Message> pendingMessages = messageRepository.findByRecipientIdAndStatus(recipient.getId(), MessageStatus.STORED);

        if (pendingMessages.isEmpty()) {
            return;
        }

        Instant deliveredAt = Instant.now();
        for (Message message : pendingMessages) {
            message.setStatus(MessageStatus.DELIVERED);
            message.setDeliveredAt(deliveredAt);
            messagingTemplate.convertAndSendToUser(recipientUsername, "/queue/messages", toResponse(message));
        }

        messageRepository.saveAll(pendingMessages);
    }

    private EncryptedMessageResponse toResponse(Message message) {
        return new EncryptedMessageResponse(
                message.getId(),
                new ChatParticipantResponse(
                        message.getSender().getId(),
                        message.getSender().getUsername(),
                        message.getSender().getDisplayName()
                ),
                new ChatParticipantResponse(
                        message.getRecipient().getId(),
                        message.getRecipient().getUsername(),
                        message.getRecipient().getDisplayName()
                ),
                message.getCipherText(),
                message.getIv(),
                message.getEncryptedAesKeyForSender(),
                message.getEncryptedAesKeyForRecipient(),
                message.getAlgorithm(),
                message.getStatus().name(),
                message.getCreatedAt(),
                message.getDeliveredAt()
        );
    }
}
