package com.example.securechat.dto.user;

public record UserSummaryResponse(
        Long id,
        String username,
        String displayName,
        String publicKey,
        boolean online
) {
}

