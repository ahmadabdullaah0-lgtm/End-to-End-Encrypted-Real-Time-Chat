package com.example.securechat.dto.auth;

import com.example.securechat.dto.user.UserProfileResponse;
import java.time.Instant;

public record AuthResponse(
        String token,
        Instant expiresAt,
        UserProfileResponse user
) {
}

