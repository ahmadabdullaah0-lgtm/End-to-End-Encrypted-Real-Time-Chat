package com.example.securechat.dto.user;

public record UserProfileResponse(
        Long id,
        String username,
        String displayName,
        String publicKey
) {
}

