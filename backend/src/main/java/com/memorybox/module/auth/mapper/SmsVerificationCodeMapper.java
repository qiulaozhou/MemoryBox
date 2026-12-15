package com.memorybox.module.auth.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.memorybox.module.auth.entity.SmsVerificationCode;
import org.apache.ibatis.annotations.Mapper;

@Mapper
public interface SmsVerificationCodeMapper extends BaseMapper<SmsVerificationCode> {
}
