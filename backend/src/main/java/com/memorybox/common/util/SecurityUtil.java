package com.memorybox.common.util;

import com.memorybox.common.exception.BusinessException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

public class SecurityUtil {

    /**
     * 获取当前登录用户ID
     * @return 用户ID，未登录返回 null
     */
    public static Long getCurrentUserId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null) {
            return null;
        }

        Object principal = authentication.getPrincipal();
        if (principal instanceof Number number) {
            return number.longValue();
        }

        if (principal instanceof String text) {
            String normalized = text.trim();
            if (normalized.isEmpty() || "anonymousUser".equalsIgnoreCase(normalized)) {
                return null;
            }
            try {
                return Long.parseLong(normalized);
            } catch (NumberFormatException ignored) {
                return null;
            }
        }

        return null;
    }

    /**
     * 获取当前登录用户ID（必须登录）
     */
    public static Long requireCurrentUserId() {
        Long userId = getCurrentUserId();
        if (userId == null) {
            throw BusinessException.unauthorized("未登录或Token已失效");
        }
        return userId;
    }
}
