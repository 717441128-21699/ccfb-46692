// 基础档案：作业海区与辖区渔船（演示用虚构数据）
import type { SeaZone, Vessel } from './types';

/**
 * 6 个作业海区，其中 A2、B1 在休渔期内禁捕。
 * 坐标为示意图百分比坐标 + 大致经纬度（模拟定位），非真实海图。
 */
export const ZONES: SeaZone[] = [
  { id: 'A1', name: 'A1 近岸桁杆区', x: 24, y: 62, r: 13, bannedInMoratorium: false, lat: 30.12, lng: 121.86 },
  { id: 'A2', name: 'A2 禁渔保护区', x: 38, y: 40, r: 11, bannedInMoratorium: true, lat: 30.28, lng: 122.02 },
  { id: 'B1', name: 'B1 产卵场保护区', x: 58, y: 30, r: 12, bannedInMoratorium: true, lat: 30.42, lng: 122.24 },
  { id: 'B2', name: 'B2 外海拖网区', x: 70, y: 55, r: 14, bannedInMoratorium: false, lat: 30.18, lng: 122.4 },
  { id: 'C1', name: 'C1 流网作业区', x: 46, y: 68, r: 12, bannedInMoratorium: false, lat: 30.05, lng: 122.1 },
  { id: 'C2', name: 'C2 外海锚地区', x: 82, y: 74, r: 10, bannedInMoratorium: false, lat: 29.96, lng: 122.58 },
];

export const VESSELS: Vessel[] = [
  { id: 'V01', name: '浙岱渔01816', owner: '陈阿海', captain: '陈阿海', familyPhone: '138****2014', homePort: '岱山高亭港' },
  { id: 'V02', name: '浙岱渔02237', owner: '李卫东', captain: '李卫东', familyPhone: '139****8852', homePort: '岱山高亭港' },
  { id: 'V03', name: '浙岱渔03098', owner: '王福根', captain: '王福根', familyPhone: '137****6630', homePort: '岱山衢山港' },
  { id: 'V04', name: '浙岱渔04125', owner: '张美龙', captain: '张美龙', familyPhone: '135****1178', homePort: '岱山长涂港' },
  { id: 'V05', name: '浙岱渔05266', owner: '刘国平', captain: '刘国平', familyPhone: '136****9921', homePort: '岱山高亭港' },
  { id: 'V06', name: '浙岱渔06342', owner: '赵金宝', captain: '赵金宝', familyPhone: '138****4407', homePort: '岱山衢山港' },
  { id: 'V07', name: '浙岱渔07459', owner: '周文斌', captain: '周文斌', familyPhone: '139****3318', homePort: '岱山长涂港' },
  { id: 'V08', name: '浙岱渔08503', owner: '吴永康', captain: '吴永康', familyPhone: '137****7765', homePort: '岱山高亭港' },
  { id: 'V09', name: '浙岱渔09671', owner: '郑学军', captain: '郑学军', familyPhone: '135****5520', homePort: '岱山衢山港' },
  { id: 'V10', name: '浙岱渔10728', owner: '孙建明', captain: '孙建明', familyPhone: '136****2249', homePort: '岱山高亭港' },
  { id: 'V11', name: '浙岱渔11854', owner: '马国良', captain: '马国良', familyPhone: '138****6693', homePort: '岱山长涂港' },
  { id: 'V12', name: '浙岱渔12960', owner: '朱海平', captain: '朱海平', familyPhone: '139****1084', homePort: '岱山高亭港' },
  { id: 'V13', name: '浙岱渔13077', owner: '胡志方', captain: '胡志方', familyPhone: '137****8846', homePort: '岱山衢山港' },
  { id: 'V14', name: '浙岱渔14182', owner: '林永法', captain: '林永法', familyPhone: '135****3307', homePort: '岱山高亭港' },
  { id: 'V15', name: '浙岱渔15293', owner: '何正海', captain: '何正海', familyPhone: '136****7712', homePort: '岱山长涂港' },
  { id: 'V16', name: '浙岱渔16308', owner: '高志荣', captain: '高志荣', familyPhone: '138****9954', homePort: '岱山衢山港' },
  { id: 'V17', name: '浙岱渔17419', owner: '罗阿康', captain: '罗阿康', familyPhone: '139****2268', homePort: '岱山高亭港' },
  { id: 'V18', name: '浙岱渔18526', owner: '梁国华', captain: '梁国华', familyPhone: '137****5531', homePort: '岱山高亭港' },
  { id: 'V19', name: '浙岱渔19634', owner: '宋世友', captain: '宋世友', familyPhone: '135****8870', homePort: '岱山长涂港' },
  { id: 'V20', name: '浙岱渔20745', owner: '唐玉祥', captain: '唐玉祥', familyPhone: '136****1196', homePort: '岱山衢山港' },
  { id: 'V21', name: '浙岱渔21851', owner: '许阿宝', captain: '许阿宝', familyPhone: '138****4423', homePort: '岱山高亭港' },
  { id: 'V22', name: '浙岱渔22968', owner: '韩德发', captain: '韩德发', familyPhone: '139****6657', homePort: '岱山长涂港' },
  { id: 'V23', name: '浙岱渔23074', owner: '冯立军', captain: '冯立军', familyPhone: '137****2098', homePort: '岱山衢山港' },
  { id: 'V24', name: '浙岱渔24180', owner: '董海强', captain: '董海强', familyPhone: '135****7741', homePort: '岱山高亭港' },
];
