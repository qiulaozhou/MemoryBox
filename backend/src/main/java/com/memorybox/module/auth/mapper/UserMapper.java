package com.memorybox.module.auth.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.memorybox.module.auth.entity.User;
import org.apache.ibatis.annotations.Mapper;

@Mapper
public interface UserMapper extends BaseMapper<User> {
    // BaseMapper已提供基础CRUD，暂不需要自定义方法
}