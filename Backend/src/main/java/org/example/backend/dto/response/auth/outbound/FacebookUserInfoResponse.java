package org.example.backend.dto.response.auth.outbound;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class FacebookUserInfoResponse {
    String id;
    String name;
    String email;
    Picture picture;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @FieldDefaults(level = AccessLevel.PRIVATE)
    public static class Picture {
        PictureData data;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @FieldDefaults(level = AccessLevel.PRIVATE)
    public static class PictureData {
        String url;
    }

    public String getAvatarUrl() {
        if (picture != null && picture.getData() != null && picture.getData().getUrl() != null) {
            return picture.getData().getUrl();
        }
        return "";
    }
}
