export function preferences(){
 try{return JSON.parse(localStorage.getItem('saiko-look'))||{}}catch{return {}}
}
