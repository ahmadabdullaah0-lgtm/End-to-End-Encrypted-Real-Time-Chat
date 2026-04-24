package com.example.securechat.dto.message;

import java.time.Instant;

public record EncryptedMessageResponse(
        Long id,
        ChatParticipantResponse sender,
        ChatParticipantResponse recipient,
        String cipherText,
        String iv,
        String encryptedAesKeyForSender,
        String encryptedAesKeyForRecipient,
        String algorithm,
        String status,
        Instant createdAt,
        Instant deliveredAt
) {
}

