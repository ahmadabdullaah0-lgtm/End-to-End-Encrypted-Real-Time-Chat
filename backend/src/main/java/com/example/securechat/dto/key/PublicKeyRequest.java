package com.example.securechat.dto.key;

import jakarta.validation.constraints.NotBlank;

public record PublicKeyRequest(
        @NotBlank
        String publicKey,

        String algorithm
) {
}

