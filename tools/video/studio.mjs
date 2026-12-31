export const western='red-dead-redemption-2';
export function script(id,b){
 if(id===western) return [
 'Nếu cả miền Tây đang săn đuổi bạn,','bạn sẽ chạy về đâu?',
 'Nước Mỹ, năm 1899.','Thời của những tay súng sắp tàn.',
 'Sau một vụ cướp thất bại,','cả băng phải bỏ trốn.',
 'Giữa lòng trung thành với anh em,','và điều mà bạn tin là đúng,',
 'bạn sẽ chọn bên nào?', 'Khám phá miền viễn Tây trên GamePort.'];
 const lines=[];
 for(const word of b.summary.split(/\s+/)){
  if(!lines.length || (lines.at(-1)+' '+word).length>35) lines.push(word.slice(0,35));
  else lines[lines.length-1]+=' '+word;
 }
 return [b.title.slice(0,36),b.genre,...lines.slice(0,5),
  ...b.info.filter(([k])=>k!=='Thể loại').map(([k,v])=>k+' • '+v.slice(0,23))].slice(0,9)
  .concat('Xem chi tiết trên GamePort.');
}
