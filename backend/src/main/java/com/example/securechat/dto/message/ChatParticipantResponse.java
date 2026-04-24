package com.example.securechat.dto.message;

public record ChatParticipantResponse(
        Long id,
        String username,
        String displayName
) {
}

