package org.example.backend.service.auth;

import org.example.backend.dto.request.auth.ChangePasswordRequest;
import org.example.backend.entity.User.User;
import org.example.backend.exception.AppException;
import org.example.backend.repository.auth.UserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.authentication.AuthenticationCredentialsNotFoundException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.junit.jupiter.SpringJUnitConfig;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@SpringJUnitConfig(UserPasswordTest.Config.class)
class UserPasswordTest {
    @Configuration(proxyBeanMethods = false)
    @EnableMethodSecurity
    static class Config {
        @Bean PasswordEncoder encoder() { return new BCryptPasswordEncoder(4); }

        @Bean
        UserService service(UserRepository users, AuthenticationService auth, PasswordEncoder encoder) {
            return new UserService(users, null, null, encoder, null, null, null, null, auth);
        }
    }

    @MockitoBean UserRepository users;
    @MockitoBean AuthenticationService auth;
    @Autowired PasswordEncoder encoder;
    @Autowired UserService service;
    User user;

    @BeforeEach
    void signIn() {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken("alice", null, List.of()));
        user = User.builder().username("alice").password(encoder.encode("OldPass123")).build();
        when(auth.getUserByContext()).thenReturn(user);
    }

    @AfterEach
    void signOut() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void changesAuthenticatedUsersPasswordThroughSecurityProxy() {
        service.updatePassword(new ChangePasswordRequest("OldPass123", "NewPass456", "NewPass456"));
        verify(users).save(user);
        assertTrue(encoder.matches("NewPass456", user.getPassword()));
        assertFalse(encoder.matches("OldPass123", user.getPassword()));
    }

    @ParameterizedTest
    @CsvSource({"WrongPass1,NewPass456,NewPass456", "OldPass123,OldPass123,OldPass123",
            "OldPass123,NewPass456,OtherPass7"})
    void rejectsInvalidChange(String oldPassword, String next, String confirmation) {
        String hash = user.getPassword();
        assertThrows(AppException.class, () -> service.updatePassword(
                new ChangePasswordRequest(oldPassword, next, confirmation)));
        assertEquals(hash, user.getPassword());
        verifyNoInteractions(users);
    }

    @Test
    void rejectsMissingSessionBeforeReadingUser() {
        SecurityContextHolder.clearContext();
        assertThrows(AuthenticationCredentialsNotFoundException.class, () -> service.updatePassword(
                new ChangePasswordRequest("OldPass123", "NewPass456", "NewPass456")));
        verifyNoInteractions(auth, users);
    }
}
