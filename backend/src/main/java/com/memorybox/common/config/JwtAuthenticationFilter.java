package com.memorybox.common.config;

import com.memorybox.module.auth.entity.User;
import com.memorybox.module.auth.mapper.UserMapper;
import io.jsonwebtoken.Claims;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtUtil jwtUtil;
    private final UserMapper userMapper;

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        String token = extractToken(request);
        Claims claims = StringUtils.hasText(token) ? jwtUtil.parseClaims(token) : null;

        // 只接受 access token（refresh token 不能直接调业务接口）
        if (claims != null && "access".equals(claims.get("type"))) {
            try {
                // 每次查库校验用户状态与角色，封禁/降权即时生效
                User user = userMapper.selectById(Long.parseLong(claims.getSubject()));
                if (user != null && Integer.valueOf(1).equals(user.getStatus())) {
                    String role = StringUtils.hasText(user.getRole()) ? user.getRole().toUpperCase() : "USER";
                    // 将userId存入Security上下文，后续Controller可通过SecurityContextHolder获取
                    UsernamePasswordAuthenticationToken authentication =
                            new UsernamePasswordAuthenticationToken(
                                    user.getId(),
                                    null,
                                    List.of(new SimpleGrantedAuthority("ROLE_" + role))
                            );
                    SecurityContextHolder.getContext().setAuthentication(authentication);
                }
            } catch (Exception e) {
                log.warn("JWT解析失败: {}", e.getMessage());
            }
        }

        filterChain.doFilter(request, response);
    }

    /** 从 Authorization: Bearer xxx 中提取Token */
    private String extractToken(HttpServletRequest request) {
        String bearerToken = request.getHeader("Authorization");
        if (StringUtils.hasText(bearerToken) && bearerToken.startsWith("Bearer ")) {
            return bearerToken.substring(7);
        }
        return null;
    }
}
