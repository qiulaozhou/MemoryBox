package com.memorybox.module.auth.sms;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.memorybox.common.exception.BusinessException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.UUID;

@Slf4j
@Component
public class AliyunSmsSender {

    private static final DateTimeFormatter ISO_8601_UTC =
            DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss'Z'").withZone(ZoneOffset.UTC);

    private final HttpClient httpClient = HttpClient.newHttpClient();
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Value("${aliyun.sms.enabled:false}")
    private boolean enabled;

    @Value("${aliyun.sms.endpoint:dysmsapi.aliyuncs.com}")
    private String endpoint;

    @Value("${aliyun.sms.verify-endpoint:dypnsapi.aliyuncs.com}")
    private String verifyEndpoint;

    @Value("${aliyun.sms.region-id:cn-hangzhou}")
    private String regionId;

    @Value("${aliyun.sms.country-code:86}")
    private String countryCode;

    @Value("${aliyun.sms.api-mode:AUTO}")
    private String apiMode;

    @Value("${aliyun.sms.access-key-id:}")
    private String accessKeyId;

    @Value("${aliyun.sms.access-key-secret:}")
    private String accessKeySecret;

    @Value("${aliyun.sms.sign-name:}")
    private String signName;

    @Value("${aliyun.sms.template-code.register:}")
    private String registerTemplateCode;

    @Value("${aliyun.sms.template-code.reset-password:}")
    private String resetPasswordTemplateCode;

    @Value("${aliyun.sms.template-param.code-key:code}")
    private String codeParamKey;

    @Value("${aliyun.sms.template-param.validity-key:min}")
    private String validityParamKey;

    @Value("${aliyun.sms.template-param.validity-value:5}")
    private String validityParamValue;

    public void sendRegisterCode(String phone, String code) {
        sendSms(phone, code, registerTemplateCode, "REGISTER");
    }

    public void sendResetPasswordCode(String phone, String code) {
        sendSms(phone, code, resetPasswordTemplateCode, "RESET_PASSWORD");
    }

    private void sendSms(String phone, String code, String templateCode, String scene) {
        if (!enabled) {
            log.info("[SMS-MOCK] scene={}, phone={}, code={}", scene, maskPhone(phone), code);
            return;
        }

        String normalizedTemplateCode = normalizeTemplateCode(templateCode);

        List<String> missingFields = new ArrayList<>();
        if (!StringUtils.hasText(accessKeyId)) {
            missingFields.add("access-key-id");
        }
        if (!StringUtils.hasText(accessKeySecret)) {
            missingFields.add("access-key-secret");
        }
        if (!StringUtils.hasText(signName)) {
            missingFields.add("sign-name");
        }
        if (!StringUtils.hasText(normalizedTemplateCode)) {
            missingFields.add("template-code");
        }
        if (!missingFields.isEmpty()) {
            throw BusinessException.of("短信服务配置不完整，缺少: " + String.join(", ", missingFields));
        }

        SmsApiMode mode = resolveMode(normalizedTemplateCode);
        String resolvedEndpoint = resolveEndpoint(mode);
        TreeMap<String, String> params = new TreeMap<>();
        params.put("Version", "2017-05-25");
        params.put("RegionId", regionId);
        params.put("Format", "JSON");
        params.put("AccessKeyId", accessKeyId);
        params.put("SignatureMethod", "HMAC-SHA1");
        params.put("SignatureVersion", "1.0");
        params.put("SignatureNonce", UUID.randomUUID().toString());
        params.put("Timestamp", ISO_8601_UTC.format(Instant.now()));

        if (mode == SmsApiMode.DYPNS_VERIFY) {
            params.put("Action", "SendSmsVerifyCode");
            params.put("PhoneNumber", phone);
            params.put("CountryCode", countryCode);
            params.put("SignName", signName);
            params.put("TemplateCode", normalizedTemplateCode);
            params.put("TemplateParam", buildTemplateParam(code, true));
        } else {
            params.put("Action", "SendSms");
            params.put("PhoneNumbers", phone);
            params.put("SignName", signName);
            params.put("TemplateCode", normalizedTemplateCode);
            params.put("TemplateParam", buildTemplateParam(code, false));
        }

        String signature = sign(params, accessKeySecret);
        params.put("Signature", signature);

        String query = canonicalQuery(params);
        String url = "https://" + resolvedEndpoint + "/?" + query;

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(url))
                .timeout(Duration.ofSeconds(10))
                .GET()
                .build();

        try {
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            String body = response.body() == null ? "" : response.body();
            String responseCode = parseResponseCode(body);
            if (response.statusCode() != 200 || !"OK".equalsIgnoreCase(responseCode)) {
                log.error("Aliyun SMS failed, status={}, code={}, body={}",
                        response.statusCode(), responseCode, body);
                if (StringUtils.hasText(responseCode)) {
                    if ("isv.SMS_TEMPLATE_ILLEGAL".equalsIgnoreCase(responseCode)) {
                        throw BusinessException.of("短信模板不可用，请确认签名和模板为同一服务内可用组合");
                    }
                    throw BusinessException.of("短信发送失败(" + responseCode + ")，请稍后重试");
                }
                throw BusinessException.of("短信发送失败，请稍后重试");
            }
        } catch (BusinessException ex) {
            throw ex;
        } catch (Exception ex) {
            log.error("Aliyun SMS request error", ex);
            throw BusinessException.of("短信发送失败，请稍后重试");
        }
    }

    private String buildTemplateParam(String code, boolean includeValidity) {
        try {
            Map<String, String> payload = new LinkedHashMap<>();
            payload.put(codeParamKey, code);
            if (includeValidity && StringUtils.hasText(validityParamKey) && StringUtils.hasText(validityParamValue)) {
                payload.put(validityParamKey, validityParamValue);
            }
            return objectMapper.writeValueAsString(payload);
        } catch (Exception ex) {
            throw BusinessException.of("短信模板参数生成失败");
        }
    }

    private String parseResponseCode(String responseBody) {
        if (!StringUtils.hasText(responseBody)) {
            return "";
        }
        try {
            JsonNode root = objectMapper.readTree(responseBody);
            return root.path("Code").asText("");
        } catch (Exception ex) {
            log.warn("Parse aliyun sms response failed: {}", responseBody);
            return "";
        }
    }

    private SmsApiMode resolveMode(String normalizedTemplateCode) {
        if (StringUtils.hasText(apiMode)) {
            String mode = apiMode.trim().toUpperCase(Locale.ROOT);
            if ("DYPNS_VERIFY".equals(mode)) {
                return SmsApiMode.DYPNS_VERIFY;
            }
            if ("DYSMS".equals(mode)) {
                return SmsApiMode.DYSMS;
            }
        }
        if (normalizedTemplateCode.startsWith("SMS_")) {
            return SmsApiMode.DYSMS;
        }
        if (normalizedTemplateCode.matches("^\\d+$")) {
            return SmsApiMode.DYPNS_VERIFY;
        }
        return SmsApiMode.DYSMS;
    }

    private String resolveEndpoint(SmsApiMode mode) {
        if (mode == SmsApiMode.DYPNS_VERIFY) {
            return StringUtils.hasText(verifyEndpoint) ? verifyEndpoint : "dypnsapi.aliyuncs.com";
        }
        return StringUtils.hasText(endpoint) ? endpoint : "dysmsapi.aliyuncs.com";
    }

    private String normalizeTemplateCode(String templateCode) {
        if (!StringUtils.hasText(templateCode)) {
            return "";
        }
        String current = templateCode.trim();
        while (current.length() > 1) {
            if ((current.startsWith("\"") && current.endsWith("\""))
                    || (current.startsWith("'") && current.endsWith("'"))) {
                current = current.substring(1, current.length() - 1).trim();
                continue;
            }
            break;
        }
        return current;
    }

    private String sign(TreeMap<String, String> params, String secret) {
        String canonicalized = canonicalQuery(params);
        String stringToSign = "GET&%2F&" + percentEncode(canonicalized);
        try {
            Mac mac = Mac.getInstance("HmacSHA1");
            SecretKeySpec keySpec = new SecretKeySpec((secret + "&").getBytes(StandardCharsets.UTF_8), "HmacSHA1");
            mac.init(keySpec);
            byte[] signData = mac.doFinal(stringToSign.getBytes(StandardCharsets.UTF_8));
            return Base64.getEncoder().encodeToString(signData);
        } catch (Exception ex) {
            throw BusinessException.of("短信签名失败");
        }
    }

    private String canonicalQuery(Map<String, String> params) {
        StringBuilder builder = new StringBuilder();
        boolean first = true;
        for (Map.Entry<String, String> entry : params.entrySet()) {
            if (!first) {
                builder.append("&");
            }
            first = false;
            builder.append(percentEncode(entry.getKey()))
                    .append("=")
                    .append(percentEncode(entry.getValue()));
        }
        return builder.toString();
    }

    private String percentEncode(String value) {
        return URLEncoder.encode(value == null ? "" : value, StandardCharsets.UTF_8)
                .replace("+", "%20")
                .replace("*", "%2A")
                .replace("%7E", "~");
    }

    private String maskPhone(String phone) {
        if (!StringUtils.hasText(phone) || phone.length() < 7) {
            return "***";
        }
        return phone.substring(0, 3) + "****" + phone.substring(phone.length() - 4);
    }

    private enum SmsApiMode {
        DYSMS,
        DYPNS_VERIFY
    }
}
