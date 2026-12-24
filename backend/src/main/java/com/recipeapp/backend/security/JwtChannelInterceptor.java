package com.recipeapp.backend.security;

import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.MessagingException;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.stereotype.Component;

// Proverava JWT kad se klijent poveže preko WebSocketa (isti token kao za REST).
@Component
public class JwtChannelInterceptor implements ChannelInterceptor {

    private static final String USER_QUEUE = "/user/queue/";

    private final JwtDecoder jwtDecoder;
    private final JwtAuthenticationConverter jwtAuthenticationConverter;

    public JwtChannelInterceptor(
            JwtDecoder jwtDecoder,
            JwtAuthenticationConverter jwtAuthenticationConverter
    ) {
        this.jwtDecoder = jwtDecoder;
        this.jwtAuthenticationConverter = jwtAuthenticationConverter;
    }

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        StompHeaderAccessor accessor =
                MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);

        if (accessor == null || accessor.getCommand() == null) {
            return message;
        }

        StompCommand command = accessor.getCommand();

        if (StompCommand.CONNECT.equals(command)) {
            // Od sada Spring zna ko je korisnik na ovoj vezi.
            accessor.setUser(authenticate(accessor.getFirstNativeHeader("Authorization")));
        } else if (StompCommand.SUBSCRIBE.equals(command)) {
            String destination = accessor.getDestination();

            // Dozvoljeno je pratiti samo svoja obaveštenja.
            if (accessor.getUser() == null || destination == null || !destination.startsWith(USER_QUEUE)) {
                throw new MessagingException("Subscription not allowed");
            }
        } else if (StompCommand.SEND.equals(command)) {
            // Klijent samo prima obaveštenja, ne šalje poruke.
            throw new MessagingException("Sending messages is not allowed");
        }

        return message;
    }

    private Authentication authenticate(String header) {
        if (header == null || !header.startsWith("Bearer ")) {
            throw new MessagingException("Missing token");
        }

        try {
            Jwt jwt = jwtDecoder.decode(header.substring("Bearer ".length()));
            return jwtAuthenticationConverter.convert(jwt);
        } catch (JwtException exception) {
            throw new MessagingException("Invalid token");
        }
    }
}
