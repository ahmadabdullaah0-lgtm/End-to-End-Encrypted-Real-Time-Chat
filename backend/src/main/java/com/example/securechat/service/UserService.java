package com.example.securechat.service;

import com.example.securechat.dto.user.UserProfileResponse;
import com.example.securechat.dto.user.UserSummaryResponse;
import com.example.securechat.exception.ResourceNotFoundException;
import com.example.securechat.model.User;
import com.example.securechat.repository.UserRepository;
import java.util.Comparator;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PresenceService presenceService;

    public UserService(UserRepository userRepository, PresenceService presenceService) {
        this.userRepository = userRepository;
        this.presenceService = presenceService;
    }

    public User getById(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }

    public User getByUsername(String username) {
        return userRepository.findByUsernameIgnoreCase(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }

    public UserProfileResponse toProfile(User user) {
        return new UserProfileResponse(
                user.getId(),
                user.getUsername(),
                user.getDisplayName(),
                user.getPublicKey() != null ? user.getPublicKey().getPublicKey() : null
        );
    }

    public List<UserSummaryResponse> listOtherUsers(Long currentUserId) {
        return userRepository.findAll().stream()
                .filter(user -> !user.getId().equals(currentUserId))
                .sorted(Comparator.comparing(User::getDisplayName, String.CASE_INSENSITIVE_ORDER))
                .map(user -> new UserSummaryResponse(
                        user.getId(),
                        user.getUsername(),
                        user.getDisplayName(),
                        user.getPublicKey() != null ? user.getPublicKey().getPublicKey() : null,
                        presenceService.isOnline(user.getUsername())
                ))
                .toList();
    }
}

