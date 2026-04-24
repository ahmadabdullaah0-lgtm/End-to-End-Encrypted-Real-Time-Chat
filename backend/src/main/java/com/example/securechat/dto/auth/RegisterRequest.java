package com.example.securechat.dto.auth;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
        @NotBlank
        @Size(min = 3, max = 50)
        String username,

        @NotBlank
        @Size(min = 2, max = 100)
        String displayName,

        @NotBlank
        @Size(min = 8, max = 72)
        String password
) {
}

