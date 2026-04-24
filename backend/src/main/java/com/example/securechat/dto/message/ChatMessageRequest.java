package com.example.securechat.dto.message;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record ChatMessageRequest(
        @NotNull
        Long recipientId,

        @NotBlank
        String cipherText,

        @NotBlank
        String iv,

        @NotBlank
        String encryptedAesKeyForSender,

        @NotBlank
        String encryptedAesKeyForRecipient
) {
}

