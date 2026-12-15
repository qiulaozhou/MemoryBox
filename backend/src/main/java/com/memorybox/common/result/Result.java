package com.memorybox.common.result;

import lombok.Data;

@Data
public class Result<T> {

    private Integer code;
    private String message;
    private T data;

    private Result(Integer code, String message, T data) {
        this.code = code;
        this.message = message;
        this.data = data;
    }

    /** 成功，有数据 */
    public static <T> Result<T> success(T data) {
        return new Result<>(200, "success", data);
    }

    /** 成功，有数据，自定义消息 */
    public static <T> Result<T> success(T data, String message) {
        return new Result<>(200, message, data);
    }

    /** 成功，无数据 */
    public static <T> Result<T> success() {
        return new Result<>(200, "success", null);
    }
    
    /** 成功，无数据，自定义消息 */
    public static <T> Result<T> success(String message) {
        return new Result<>(200, message, null);
    }

    /** 失败 */
    public static <T> Result<T> fail(Integer code, String message) {
        return new Result<>(code, message, null);
    }

    /** 常用失败码 */
    public static <T> Result<T> unauthorized() {
        return fail(40101, "未登录或Token已过期");
    }

    public static <T> Result<T> forbidden() {
        return fail(40301, "无权限访问");
    }

    public static <T> Result<T> badRequest(String message) {
        return fail(40001, message);
    }

    public static <T> Result<T> serverError() {
        return fail(50001, "服务器内部错误");
    }
}