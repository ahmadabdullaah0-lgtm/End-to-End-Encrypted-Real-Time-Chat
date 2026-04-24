package com.example.securechat.controller;

import com.example.securechat.dto.user.UserProfileResponse;
import com.example.securechat.dto.user.UserSummaryResponse;
import com.example.securechat.security.AuthenticatedUser;
import com.example.securechat.service.UserService;
import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/me")
    public UserProfileResponse getCurrentUser(@AuthenticationPrincipal AuthenticatedUser user) {
        return userService.toProfile(userService.getById(user.getId()));
    }

    @GetMapping
    public List<UserSummaryResponse> listUsers(@AuthenticationPrincipal AuthenticatedUser user) {
        return userService.listOtherUsers(user.getId());
    }
}

