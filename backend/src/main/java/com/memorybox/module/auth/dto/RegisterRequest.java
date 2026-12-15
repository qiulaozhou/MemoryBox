package com.memorybox.module.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class RegisterRequest {

    /** 邮箱或手机号，二选一（业务层校验） */
    private String email;

    @Pattern(regexp = "^$|^1[3-9]\\d{9}$", message = "手机号格式不正确")
    private String phone;

    /** 手机注册验证码（手机号注册时必填） */
    @Pattern(regexp = "^$|^\\d{6}$", message = "验证码必须为6位数字")
    private String verifyCode;

    @NotBlank(message = "密码不能为空")
    @Size(min = 6, max = 50, message = "密码长度6-50位")
    private String password;

    @Size(max = 50, message = "昵称最长50字符")
    private String nickname;
}
