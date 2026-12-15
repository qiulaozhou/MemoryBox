package com.memorybox.module.ai.client;

import com.memorybox.common.exception.BusinessException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.client.RestTemplate;

import java.util.*;

@Component
@Slf4j
public class AiApiClient {

    @Value("${ai.base-url}")
    private String baseUrl;

    @Value("${ai.api-key}")
    private String apiKey;

    @Value("${ai.model}")
    private String model;

    @Value("${ai.embedding-model:embedding-3}")
    private String embeddingModel;

    @Value("${ai.timeout:30}")
    private int timeout;

    private final RestTemplate restTemplate;

    public AiApiClient() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(10000);
        factory.setReadTimeout(30000);
        this.restTemplate = new RestTemplate(factory);
    }

    /**
     * 调用LLM，传入消息列表，返回AI回复文本
     */
    @SuppressWarnings("unchecked")
    public String chat(List<Map<String, String>> messages) {
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.set("Authorization", "Bearer " + apiKey);

            Map<String, Object> body = new HashMap<>();
            body.put("model", model);
            body.put("messages", messages);
            body.put("max_tokens", 1000);
            body.put("temperature", 0.7);

            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, headers);
            String url = baseUrl + "/chat/completions";

            ResponseEntity<Map> response = restTemplate.postForEntity(url, entity, Map.class);

            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                List<Map> choices = (List<Map>) response.getBody().get("choices");
                if (choices != null && !choices.isEmpty()) {
                    Map<?, ?> message = (Map<?, ?>) choices.get(0).get("message");
                    return (String) message.get("content");
                }
            }
            throw new BusinessException(50001, "AI服务返回异常");

        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            log.error("AI API调用失败", e);
            throw new BusinessException(50002, "AI服务暂时不可用，请稍后重试");
        }
    }

    /**
     * 快捷方法：单条用户消息
     */
    public String chatSimple(String systemPrompt, String userContent) {
        List<Map<String, String>> messages = new ArrayList<>();
        if (StringUtils.hasText(systemPrompt)) {
            messages.add(Map.of("role", "system", "content", systemPrompt));
        }
        messages.add(Map.of("role", "user", "content", userContent));
        return chat(messages);
    }

    /**
     * 获取文本向量，用于RAG向量检索
     */
    @SuppressWarnings("unchecked")
    public List<Double> embedding(String input) {
        if (!StringUtils.hasText(input)) {
            return Collections.emptyList();
        }
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.set("Authorization", "Bearer " + apiKey);

            Map<String, Object> body = new HashMap<>();
            body.put("model", embeddingModel);
            body.put("input", input);

            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, headers);
            String url = baseUrl + "/embeddings";

            ResponseEntity<Map> response = restTemplate.postForEntity(url, entity, Map.class);
            if (!response.getStatusCode().is2xxSuccessful() || response.getBody() == null) {
                throw new BusinessException(50001, "AI向量服务返回异常");
            }

            Object dataObj = response.getBody().get("data");
            if (!(dataObj instanceof List<?> dataList) || dataList.isEmpty()) {
                return Collections.emptyList();
            }
            Object firstObj = dataList.get(0);
            if (!(firstObj instanceof Map<?, ?> firstMap)) {
                return Collections.emptyList();
            }
            Object embeddingObj = firstMap.get("embedding");
            if (!(embeddingObj instanceof List<?> embeddingList) || embeddingList.isEmpty()) {
                return Collections.emptyList();
            }

            List<Double> vector = new ArrayList<>(embeddingList.size());
            for (Object item : embeddingList) {
                if (item instanceof Number num) {
                    vector.add(num.doubleValue());
                }
            }
            return vector;
        } catch (BusinessException e) {
            throw e;
        } catch (Exception ex) {
            log.error("AI embedding 调用失败", ex);
            throw new BusinessException(50002, "AI向量服务暂时不可用，请稍后重试");
        }
    }
}
