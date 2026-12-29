import {LuTerminal,LuList,LuType,LuFileText,LuBox,LuRadio,LuPackage,LuCode,LuColumns2,LuGrid2X2,LuCrosshair,LuDroplet,LuPlay,LuLayoutDashboard,LuZap,LuHash,LuGitBranch,LuRepeat,LuClock,LuWatch,LuWifiOff,LuAperture,LuToggleRight,LuAnchor,LuShield,LuShare2,LuSend,LuHexagon,LuMapPin,LuServer,LuCompass,LuHardDrive,LuInbox,LuRss,LuCpu,LuDatabase,LuSearch,LuLink,LuLayers,LuChartNoAxesColumn,LuSlidersHorizontal,LuLock,LuRotateCw,LuChevronsRight,LuArchive,LuTarget,LuGitMerge,LuTrello,LuNavigation,LuFilter,LuCircleMinus,LuRefreshCw,LuChartPie,LuActivity,LuTrendingUp,LuGitPullRequest,LuSmartphone,LuMousePointer,LuMonitor,LuBookOpen,LuEllipsisVertical,LuRefreshCcw,LuTablet,LuSquare,LuMinimize2,LuCircleArrowDown,LuFlag,LuRotateCcw,LuUser,LuGlobe,LuCircleCheck,LuScissors,LuCopy,LuWrench,LuShuffle,LuAward} from 'react-icons/lu'
import './emblem.css'
const icons=[LuTerminal,LuList,LuType,LuFileText,LuBox,LuRadio,LuPackage,LuCode,LuColumns2,LuGrid2X2,LuCrosshair,LuDroplet,LuPlay,LuLayoutDashboard,LuZap,LuHash,LuGitBranch,LuRepeat,LuClock,LuWatch,LuWifiOff,LuAperture,LuToggleRight,LuAnchor,LuShield,LuShare2,LuSend,LuHexagon,LuMapPin,LuServer,LuCompass,LuHardDrive,LuInbox,LuRss,LuCpu,LuDatabase,LuSearch,LuLink,LuLayers,LuChartNoAxesColumn,LuSlidersHorizontal,LuLock,LuRotateCw,LuChevronsRight,LuArchive,LuTarget,LuGitMerge,LuTrello,LuNavigation,LuFilter,LuCircleMinus,LuRefreshCw,LuChartPie,LuActivity,LuTrendingUp,LuGitPullRequest,LuSmartphone,LuMousePointer,LuMonitor,LuBookOpen,LuEllipsisVertical,LuRefreshCcw,LuTablet,LuSquare,LuMinimize2,LuCircleArrowDown,LuFlag,LuRotateCcw,LuUser,LuGlobe,LuCircleCheck,LuScissors,LuCopy,LuWrench,LuShuffle,LuAward]
const cuts=[
 '50% 0,94% 23%,94% 73%,50% 100%,6% 73%,6% 23%',
 '50% 0,98% 14%,90% 68%,70% 88%,50% 100%,30% 88%,10% 68%,2% 14%',
 '50% 0,100% 45%,50% 100%,0 45%',
 '29% 0,71% 0,100% 29%,100% 71%,71% 100%,29% 100%,0 71%,0 29%',
 '50% 0,65% 15%,86% 14%,85% 35%,100% 50%,85% 65%,86% 86%,65% 85%,50% 100%,35% 85%,14% 86%,15% 65%,0 50%,15% 35%,14% 14%,35% 15%',
 '0 10%,26% 26%,50% 0,74% 26%,100% 10%,87% 77%,50% 100%,13% 77%',
 '50% 0,62% 12%,80% 9%,87% 28%,100% 38%,94% 55%,98% 72%,79% 79%,69% 97%,50% 91%,31% 97%,21% 79%,2% 72%,6% 55%,0 38%,13% 28%,20% 9%,38% 12%'
]
export default function Emblem({item,burst=false}){
 const {id,level}=item,Icon=icons[id]
 if(!Icon)return null
 const hue=(203+id*137)%360, mode=id%4
 return <span aria-hidden="true" className="ml-gem" data-burst={burst?mode:undefined}
 style={{'--lit':'hsl('+hue+',98%,76%)','--deep':'hsl('+hue+',83%,38%)','--cut':'polygon('+cuts[level]+')'}}>
 {burst&&Array.from({length:12+mode*3},(_,k)=><i key={k} style={{'--turn':(360*k/(12+mode*3))+'deg','--reach':(k%2?66:88)+'px'}}/>)}
 <span className="ml-face"><Icon/></span>
 </span>
}
