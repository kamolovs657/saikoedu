import './ornament.css'
import {FiSun,FiWind,FiFeather,FiMoon,FiHexagon,FiStar} from 'react-icons/fi'
const collection={
 wave:[FiWind,'Moviy to‘lqin','#57dcff','#134089'],
 leaf:[FiFeather,'Zumrad bog‘','#83ffc9','#005849'],
 nova:[FiMoon,'Binafsha tuman','#edb5ff','#64259a'],
 sun:[FiSun,'Oltin ufq','#ffe88d','#9b4815'],
 ice:[FiHexagon,'Muz kristali','#cbfcff','#3372aa'],
 ruby:[FiStar,'Yoqut yulduzi','#ffb2ce','#a71553']
}
export default function Ornament({id}){
 if(!collection[id])return null
 const [Icon,name,color,base]=collection[id]
 return <div className="coin-art" style={{'--jewel':color,'--base':base}}><Icon/>{name}</div>
}
