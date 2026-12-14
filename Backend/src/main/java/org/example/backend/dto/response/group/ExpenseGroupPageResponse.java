package org.example.backend.dto.response.group;

import org.springframework.data.domain.Page;

import lombok.*;
import lombok.experimental.FieldDefaults;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ExpenseGroupPageResponse<T> {
    List<T> items;
    int page;
    int size;
    long totalElements;

    public static <T> ExpenseGroupPageResponse<T> from(Page<T> source) {
        return ExpenseGroupPageResponse.<T>builder()
                .items(source.getContent())
                .page(source.getNumber())
                .size(source.getSize())
                .totalElements(source.getTotalElements())
                .build();
    }
}
