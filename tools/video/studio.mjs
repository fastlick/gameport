export const western='red-dead-redemption-2';
export function script(id,b){
 if(id===western) return [
 'Tối nay chơi gì?','Về miền Tây làm tay súng nhé!',
 'Nước Mỹ, năm 1899.','Thời của những tay súng sắp tàn.',
 'Sau một vụ cướp thất bại,','cả băng phải bỏ trốn.',
 'Giữa lòng trung thành với anh em,','và điều mà bạn tin là đúng,',
 'bạn sẽ chọn bên nào?', 'Khám phá miền viễn Tây trên GamePort.'];
 // Pack whole phrases and never truncate a title or a file size mid-word.
 function chunks(text){
  const lines=[];
  for(const word of text.split(/\s+/)){
   if(!lines.length || (lines.at(-1)+' '+word).length>37) lines.push(word);
   else lines[lines.length-1]+=' '+word;
  }
  return lines;
 }
 const title=chunks(b.title);
 const lines=title.length<=3 && title.every(t=>t.length<=42)?title:['Game mới trên GamePort'];
 if(b.genre)lines.push(b.genre);
 const story=chunks(b.summary);
 if(lines.length+story.length<=9 && story.every(t=>t.length<=42))lines.push(...story);
 for(const [key,value] of b.info){
  const phrase=key+' • '+value;
  if(key!=='Thể loại' && phrase.length<=42 && !value.endsWith('…') && lines.length<9)
   lines.push(phrase);
 }
 if(lines.length<4)lines.push('Mở trang game để xem thông tin.','Quét mã ở cuối video.');
 return lines.concat('Xem chi tiết trên GamePort.');
}

export function intro(b){
 const genre=b.genre.toLowerCase();
 const tone=b.west?'#ff8049':/đua|thể thao/.test(genre)?'#cbff48':/kinh dị|hành động/.test(genre)?'#ff526c':/nhập vai/.test(genre)?'#c49aff':'#30ffcc';
 return {tone,hook:'Tối nay chơi gì?'};
}
