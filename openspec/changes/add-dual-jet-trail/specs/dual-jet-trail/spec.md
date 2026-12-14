## ADDED Requirements

### Requirement: 可调双喷口
组件 SHALL 支持方向、配色、播放、尾流和主体配置。

#### Scenario: 更换主题
- **WHEN** 切换六套主题并编辑配色
- **THEN** 喷流和粒子随之改变，方向与长度保持不变

#### Scenario: 外部挂载
- **WHEN** 关闭机身并选用喷口原点
- **THEN** 改变方向时两个喷口的中点留在原点，暂停后尾流时间保持不变
