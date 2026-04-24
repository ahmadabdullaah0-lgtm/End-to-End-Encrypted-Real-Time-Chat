package com.example.securechat.controller;

import com.example.securechat.dto.message.EncryptedMessageResponse;
import com.example.securechat.security.AuthenticatedUser;
import com.example.securechat.service.ChatMessageService;
import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/messages")
public class MessageController {

    private final ChatMessageService chatMessageService;

    public MessageController(ChatMessageService chatMessageService) {
        this.chatMessageService = chatMessageService;
    }

    @GetMapping("/conversations/{otherUserId}")
    public List<EncryptedMessageResponse> getConversation(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long otherUserId
    ) {
        return chatMessageService.getConversation(user.getId(), otherUserId);
    }
}

