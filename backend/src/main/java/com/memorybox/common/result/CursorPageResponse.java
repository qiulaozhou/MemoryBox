package com.memorybox.common.result;

import lombok.AllArgsConstructor;
import lombok.Data;

import java.util.List;

@Data
@AllArgsConstructor
public class CursorPageResponse<T> {
    private List<T> records;
    private boolean hasMore;
    private String nextCursorDate;
    private Long nextCursorId;
}
