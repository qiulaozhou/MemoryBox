package com.memorybox.module.user.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.memorybox.module.user.entity.UserSettings;
import org.apache.ibatis.annotations.Mapper;

@Mapper
public interface UserSettingsMapper extends BaseMapper<UserSettings> {
}
