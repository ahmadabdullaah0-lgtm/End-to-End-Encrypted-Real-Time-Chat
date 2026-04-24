package com.example.securechat.service;

import com.example.securechat.dto.auth.AuthResponse;
import com.example.securechat.dto.auth.LoginRequest;
import com.example.securechat.dto.auth.RegisterRequest;
import com.example.securechat.exception.ConflictException;
import com.example.securechat.model.User;
import com.example.securechat.repository.UserRepository;
import com.example.securechat.security.AuthenticatedUser;
import com.example.securechat.security.JwtService;
import java.util.Locale;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;
    private final UserService userService;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            AuthenticationManager authenticationManager,
            UserService userService
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.authenticationManager = authenticationManager;
        this.userService = userService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String normalizedUsername = request.username().trim().toLowerCase(Locale.ROOT);
        if (userRepository.existsByUsernameIgnoreCase(normalizedUsername)) {
            throw new ConflictException("Username is already taken");
        }

        User user = new User();
        user.setUsername(normalizedUsername);
        user.setDisplayName(request.displayName().trim());
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        User savedUser = userRepository.save(user);

        AuthenticatedUser authenticatedUser = AuthenticatedUser.from(savedUser);
        String token = jwtService.generateToken(authenticatedUser);
        return new AuthResponse(token, jwtService.getExpiration(token), userService.toProfile(savedUser));
    }

    public AuthResponse login(LoginRequest request) {
        String normalizedUsername = request.username().trim().toLowerCase(Locale.ROOT);
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(normalizedUsername, request.password())
        );

        User user = userService.getByUsername(normalizedUsername);
        AuthenticatedUser authenticatedUser = AuthenticatedUser.from(user);
        String token = jwtService.generateToken(authenticatedUser);
        return new AuthResponse(token, jwtService.getExpiration(token), userService.toProfile(user));
    }
}

