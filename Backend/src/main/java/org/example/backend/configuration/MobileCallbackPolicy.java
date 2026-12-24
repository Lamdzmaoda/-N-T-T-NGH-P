package org.example.backend.configuration;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.util.Set;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Component
public final class MobileCallbackPolicy {
    private static final String NATIVE_CALLBACK = "mobile://oauth2/callback";
    private static final Pattern EAS_UPDATE_CALLBACK = Pattern.compile(
            "^exps?://u\\.expo\\.dev/update/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}/--/oauth2/callback$"
    );
    private final Set<String> expoCallbacks;

    public MobileCallbackPolicy(@Value("${MONIQ_EXPO_CALLBACK:}") String legacy,
                                @Value("${MONIQ_EXPO_CALLBACKS:}") String callbacks) {
        expoCallbacks = Stream.concat(Stream.of(legacy), Stream.of(callbacks.split(",")))
                .map(String::strip)
                .filter(MobileCallbackPolicy::validExpoUrl)
                .collect(Collectors.toUnmodifiableSet());
    }

    private static boolean validExpoUrl(String value) {
        if (!(value.startsWith("exp://") || value.startsWith("exps://")) || value.contains("*")) {
            return false;
        }
        try {
            URI uri = URI.create(value);
            return uri.getHost() != null && uri.getRawUserInfo() == null
                    && uri.getRawFragment() == null && uri.getRawQuery() == null
                    && uri.getRawPath().endsWith("/oauth2/callback");
        } catch (IllegalArgumentException e) {
            return false;
        }
    }

    public boolean allows(String callback) {
        return callback != null && (
                NATIVE_CALLBACK.equals(callback)
                        || expoCallbacks.contains(callback)
                        || EAS_UPDATE_CALLBACK.matcher(callback).matches()
        );
    }
}
