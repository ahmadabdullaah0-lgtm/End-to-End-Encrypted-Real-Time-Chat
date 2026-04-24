package com.example.securechat.websocket;

import com.example.securechat.dto.message.ChatMessageRequest;
import com.example.securechat.service.ChatMessageService;
import jakarta.validation.Valid;
import java.security.Principal;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.stereotype.Controller;

@Controller
public class ChatSocketController {

    private final ChatMessageService chatMessageService;

    public ChatSocketController(ChatMessageService chatMessageService) {
        this.chatMessageService = chatMessageService;
    }

    @MessageMapping("/chat.send")
    public void sendMessage(@Valid @Payload ChatMessageRequest request, Principal principal) {
        if (principal == null) {
            throw new IllegalStateException("WebSocket user is not authenticated");
        }
        chatMessageService.sendEncryptedMessage(principal.getName(), request);
    }

    @MessageMapping("/chat.sync")
    public void syncPendingMessages(Principal principal) {
        if (principal == null) {
            throw new IllegalStateException("WebSocket user is not authenticated");
        }
        chatMessageService.deliverPendingMessages(principal.getName());
    }
}
