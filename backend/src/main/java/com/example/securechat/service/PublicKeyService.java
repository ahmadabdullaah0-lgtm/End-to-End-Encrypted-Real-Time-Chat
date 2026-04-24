package com.example.securechat.service;

import com.example.securechat.dto.key.PublicKeyRequest;
import com.example.securechat.dto.user.UserProfileResponse;
import com.example.securechat.model.User;
import com.example.securechat.model.UserPublicKey;
import com.example.securechat.repository.UserPublicKeyRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PublicKeyService {

    private final UserService userService;
    private final UserPublicKeyRepository userPublicKeyRepository;

    public PublicKeyService(UserService userService, UserPublicKeyRepository userPublicKeyRepository) {
        this.userService = userService;
        this.userPublicKeyRepository = userPublicKeyRepository;
    }

    @Transactional
    public UserProfileResponse upsertPublicKey(Long userId, PublicKeyRequest request) {
        User user = userService.getById(userId);
        UserPublicKey publicKey = userPublicKeyRepository.findByUserId(userId).orElseGet(UserPublicKey::new);
        publicKey.setUser(user);
        publicKey.setPublicKey(request.publicKey().trim());
        publicKey.setAlgorithm(
                request.algorithm() == null || request.algorithm().isBlank()
                        ? "RSA-OAEP"
                        : request.algorithm().trim()
        );

        UserPublicKey savedKey = userPublicKeyRepository.save(publicKey);
        user.setPublicKey(savedKey);
        return userService.toProfile(user);
    }
}
