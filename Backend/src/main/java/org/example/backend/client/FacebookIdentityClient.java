package org.example.backend.client;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.experimental.NonFinal;
import lombok.extern.slf4j.Slf4j;
import org.example.backend.dto.response.auth.outbound.FacebookUserInfoResponse;
import org.example.backend.exception.AppException;
import org.example.backend.exception.ErrorCode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.Map;

@Component
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
@Slf4j
public class FacebookIdentityClient {
    @NonFinal
    @Value("${outbound.identity.facebook.app-id:}")
    String appId;

    @NonFinal
    @Value("${outbound.identity.facebook.app-secret:}")
    String appSecret;

    @NonFinal
    @Value("${outbound.identity.facebook.redirect-uri:}")
    String redirectUri;

    final RestClient restClient = RestClient.create();

    public FacebookUserInfoResponse fetchUserInfoByCode(String code, String customRedirectUri) {
        String effectiveRedirectUri = (customRedirectUri != null && !customRedirectUri.isBlank())
                ? customRedirectUri
                : redirectUri;
        try {
            @SuppressWarnings("unchecked")
            Map<String, Object> tokenResponse = restClient.get()
                    .uri(uriBuilder -> uriBuilder
                            .scheme("https")
                            .host("graph.facebook.com")
                            .path("/v20.0/oauth/access_token")
                            .queryParam("client_id", appId)
                            .queryParam("client_secret", appSecret)
                            .queryParam("redirect_uri", effectiveRedirectUri)
                            .queryParam("code", code)
                            .build())
                    .retrieve()
                    .body(Map.class);

            if (tokenResponse == null || tokenResponse.get("access_token") == null) {
                log.error("Facebook Identity Client failed to exchange code for token");
                throw new AppException(ErrorCode.UNAUTHENTICATED);
            }

            return fetchUserInfoByAccessToken(String.valueOf(tokenResponse.get("access_token")));
        } catch (AppException e) {
            throw e;
        } catch (Exception e) {
            log.error("Facebook Identity Client failed to fetch user info by code", e);
            throw new AppException(ErrorCode.UNAUTHENTICATED);
        }
    }

    public FacebookUserInfoResponse fetchUserInfoByAccessToken(String accessToken) {
        try {
            FacebookUserInfoResponse userInfo = restClient.get()
                    .uri(uriBuilder -> uriBuilder
                            .scheme("https")
                            .host("graph.facebook.com")
                            .path("/v20.0/me")
                            .queryParam("fields", "id,name,email,picture.type(large)")
                            .queryParam("access_token", accessToken)
                            .build())
                    .retrieve()
                    .body(FacebookUserInfoResponse.class);

            if (userInfo == null || userInfo.getId() == null) {
                log.error("Facebook Identity Client returned empty user info");
                throw new AppException(ErrorCode.UNAUTHENTICATED);
            }
            return userInfo;
        } catch (AppException e) {
            throw e;
        } catch (Exception e) {
            log.error("Facebook Identity Client failed to fetch user info by access token", e);
            throw new AppException(ErrorCode.UNAUTHENTICATED);
        }
    }
}
