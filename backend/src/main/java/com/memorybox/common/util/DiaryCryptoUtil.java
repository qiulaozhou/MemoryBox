package com.memorybox.common.util;

import com.memorybox.common.exception.BusinessException;
import com.memorybox.module.diary.entity.Diary;
import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.Cipher;
import javax.crypto.spec.IvParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;

@Slf4j
@Component
public class DiaryCryptoUtil {

    private final SecureRandom secureRandom = new SecureRandom();

    @Value("${diary.crypto-key:}")
    private String secret;

    @PostConstruct
    void checkKey() {
        if (secret == null || secret.length() < 32) {
            throw new IllegalStateException("diary.crypto-key 未配置或不足 32 位，请设置环境变量 DIARY_CRYPTO_KEY");
        }
    }

    public String encrypt(Long userId, String plainText) {
        if (plainText == null) {
            return null;
        }
        try {
            byte[] key = deriveKey(userId);
            byte[] iv = new byte[16];
            secureRandom.nextBytes(iv);

            Cipher cipher = Cipher.getInstance("AES/CBC/PKCS5Padding");
            cipher.init(Cipher.ENCRYPT_MODE, new SecretKeySpec(key, "AES"), new IvParameterSpec(iv));
            byte[] encrypted = cipher.doFinal(plainText.getBytes(StandardCharsets.UTF_8));

            return Base64.getEncoder().encodeToString(iv)
                    + ":"
                    + Base64.getEncoder().encodeToString(encrypted);
        } catch (Exception ex) {
            throw BusinessException.of("日记加密失败");
        }
    }

    public String decrypt(Long userId, String encryptedText) {
        if (encryptedText == null || encryptedText.isBlank()) {
            return null;
        }
        try {
            String[] parts = encryptedText.split(":", 2);
            if (parts.length != 2) {
                throw new IllegalArgumentException("Invalid encrypted payload");
            }

            byte[] iv = Base64.getDecoder().decode(parts[0]);
            byte[] encrypted = Base64.getDecoder().decode(parts[1]);
            byte[] key = deriveKey(userId);

            Cipher cipher = Cipher.getInstance("AES/CBC/PKCS5Padding");
            cipher.init(Cipher.DECRYPT_MODE, new SecretKeySpec(key, "AES"), new IvParameterSpec(iv));
            byte[] plain = cipher.doFinal(encrypted);

            return new String(plain, StandardCharsets.UTF_8);
        } catch (Exception ex) {
            throw BusinessException.of("日记解密失败");
        }
    }

    /** 取日记正文明文（加密日记自动解密）；解密失败返回 null，避免单条坏数据拖垮列表/导出 */
    public String plainContentOrNull(Diary diary) {
        if (diary == null) {
            return null;
        }
        if (!Boolean.TRUE.equals(diary.getIsEncrypted())) {
            return diary.getContent();
        }
        try {
            return decrypt(diary.getUserId(), diary.getContentEncrypted());
        } catch (Exception ex) {
            log.warn("日记解密失败: diaryId={}", diary.getId());
            return null;
        }
    }

    private byte[] deriveKey(Long userId) throws Exception {
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        String source = String.valueOf(secret) + ":" + String.valueOf(userId);
        return digest.digest(source.getBytes(StandardCharsets.UTF_8));
    }
}
