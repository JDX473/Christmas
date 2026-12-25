export const chapters=['','第一章 · 相遇','第二章 · 星夜天文台','第三章 · 落日归途']

// The caption and destination always come from the same chapter.
const endings=chapters.map((_,id)=>{
 if(!id)return null
 if(id===chapters.length-1)return {action:'return',label:'回到圣诞树',next:null}
 return {action:'next',label:'前往'+chapters[id+1],next:id+1}
})
export function chapterEnding(id){
 return endings[id]
}
