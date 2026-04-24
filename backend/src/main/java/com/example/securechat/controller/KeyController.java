package com.example.securechat.controller;

import com.example.securechat.dto.key.PublicKeyRequest;
import com.example.securechat.dto.user.UserProfileResponse;
import com.example.securechat.security.AuthenticatedUser;
import com.example.securechat.service.PublicKeyService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/keys")
public class KeyController {

    private final PublicKeyService publicKeyService;

    public KeyController(PublicKeyService publicKeyService) {
        this.publicKeyService = publicKeyService;
    }

    @PutMapping("/public")
    public UserProfileResponse upsertPublicKey(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody PublicKeyRequest request
    ) {
        return publicKeyService.upsertPublicKey(user.getId(), request);
    }
}

