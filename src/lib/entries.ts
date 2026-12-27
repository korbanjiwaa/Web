export type Entry={
 id:string;sleep:string;wake:string;minutes:number;note:string;location:string|null;document:string|null;photo:boolean;photo_path:string|null;photo_url?:string|null;created_at:string;
 display_name?:string|null;sleep_date?:string|null;quality?:number|null;mood?:string|null;
};
export const ENTRY_FIELDS='id,sleep,wake,minutes,note,location,document,photo,photo_path,created_at,display_name,sleep_date,quality,mood';
export function localDate(date=new Date()){return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');}
export function validDate(value:string){if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;const d=new Date(value+'T00:00:00Z');return !Number.isNaN(d.valueOf())&&d.toISOString().slice(0,10)===value;}
export const qualityLabel=(quality?:number|null)=>quality==null?'Tidak diisi':quality>=4?'Baik':quality===3?'Cukup':'Buruk';
