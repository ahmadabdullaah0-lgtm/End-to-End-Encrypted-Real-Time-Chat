package com.example.securechat.service;

import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Service;

@Service
public class PresenceService {

    private final ConcurrentHashMap<String, Set<String>> sessionsByUser = new ConcurrentHashMap<>();

    public void markOnline(String username, String sessionId) {
        sessionsByUser.computeIfAbsent(username, ignored -> ConcurrentHashMap.newKeySet()).add(sessionId);
    }

    public void markOffline(String username, String sessionId) {
        sessionsByUser.computeIfPresent(username, (ignored, sessions) -> {
            sessions.remove(sessionId);
            return sessions.isEmpty() ? null : sessions;
        });
    }

    public boolean isOnline(String username) {
        Set<String> sessions = sessionsByUser.get(username);
        return sessions != null && !sessions.isEmpty();
    }
}

