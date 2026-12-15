import { Tabs } from 'expo-router';
import { Colors } from '@/constants/colors';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors.amber,
        tabBarInactiveTintColor: Colors.inkMuted,
        tabBarStyle: {
          backgroundColor: Colors.cream,
          borderTopColor: Colors.border,
          borderTopWidth: 1,
          height: 60,
        },
        tabBarLabelStyle: {
          fontSize: 9,
        },
        headerShown: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: '时间线',
          tabBarIcon: ({ color, size }) => (
            <TabIcon emoji="📅" color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="search"
        options={{
          title: '搜索',
          tabBarIcon: ({ color }) => (
            <TabIcon emoji="🔍" color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="add"
        options={{
          title: '',
          tabBarIcon: () => (
            <TabFab emoji="✎" />
          ),
        }}
      />
      <Tabs.Screen
        name="memory"
        options={{
          title: '回忆',
          tabBarIcon: ({ color }) => (
            <TabIcon emoji="🔔" color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: '我的',
          tabBarIcon: ({ color }) => (
            <TabIcon emoji="👤" color={color} />
          ),
        }}
      />
    </Tabs>
  );
}

function TabIcon({ emoji, color }: { emoji: string; color: string }) {
  return (
    <Text style={{ fontSize: 18 }}>{emoji}</Text>
  );
}

function TabFab({ emoji }: { emoji: string }) {
  return (
    <View style={{
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: Colors.amber,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: -16,
      shadowColor: Colors.amber,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.4,
      shadowRadius: 12,
      elevation: 8,
    }}>
      <Text style={{ fontSize: 22, color: 'white' }}>{emoji}</Text>
    </View>
  );
}

// 为了避免导入错误，临时在这里定义
import { View, Text } from 'react-native';
