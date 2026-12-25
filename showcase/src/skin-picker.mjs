/** Default is the kit without a skin. Every other one is a stylesheet that the page fetches when it is chosen. */
const names = {default:'Default',elegant:'Elegant',fintech:'Fintech',future:'Future','vintage-cinema':'Vintage Cinema',gazette:'Gazette',play:'Play',nitro:'Nitro',hud:'HUD',neutral:'Neutral',soft:'Soft',terminal:'Terminal'};
export const skinIds = Object.keys(names);
export const skinPicker = () => '<label class="skin-picker"><span>Style</span><span class="skin-select"><select data-kit-skin aria-label="Component style">'+skinIds.map(id=>'<option value="'+id+'">'+names[id]+'</option>').join('')+'</select><svg aria-hidden="true" viewBox="0 0 12 12" fill="none" stroke="currentColor"><path d="m3 4.5 3 3 3-3"/></svg></span></label>';
