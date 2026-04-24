package com.example.securechat.repository;

import com.example.securechat.model.UserPublicKey;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserPublicKeyRepository extends JpaRepository<UserPublicKey, Long> {

    Optional<UserPublicKey> findByUserId(Long userId);

    boolean existsByUserId(Long userId);
}

