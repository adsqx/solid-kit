//# button
import Button from "@mui/material/Button";
export default () => <Button onClick={() => console.log("saved")}>Save</Button>;
//# card
import Card from "@mui/material/Card";
import CardActions from "@mui/material/CardActions";
import CardContent from "@mui/material/CardContent";
import CardHeader from "@mui/material/CardHeader";
export default () => <Card><CardHeader title="Design review" subheader="Updated just now."/><CardContent>Feedback and next steps.</CardContent><CardActions>2 comments</CardActions></Card>;
//# dialog
import { useState } from "react";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
export default () => { const [open, setOpen] = useState(false); return <><Button onClick={() => setOpen(true)}>Open</Button>
  <Dialog open={open} onClose={() => setOpen(false)}><DialogTitle>Workspace</DialogTitle><DialogContent>Body</DialogContent><DialogActions><Button onClick={() => setOpen(false)}>Close</Button></DialogActions></Dialog></>; };
//# select
import { useState } from "react";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
export default () => { const [value, setValue] = useState("studio"); return <FormControl fullWidth><InputLabel id="w">Workspace</InputLabel><Select labelId="w" label="Workspace" value={value} onChange={event => setValue(event.target.value)}>
  <MenuItem value="studio">Studio</MenuItem><MenuItem value="labs">Labs</MenuItem><MenuItem value="archive">Archive</MenuItem></Select></FormControl>; };
//# combobox
import Autocomplete from "@mui/material/Autocomplete";
import TextField from "@mui/material/TextField";
const options = ["Studio", "Labs", "Archive"];
export default () => <Autocomplete options={options} defaultValue="Studio" renderInput={params => <TextField {...params} label="Workspace"/>}/>;
//# tabs
import { useState } from "react";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
export default () => { const [at, setAt] = useState(0); return <><Tabs value={at} onChange={(_, next) => setAt(next)} aria-label="Views"><Tab label="Overview"/><Tab label="Activity"/><Tab label="Settings"/></Tabs><div role="tabpanel">{["Overview", "Activity", "Settings"][at]} panel</div></>; };
//# table
import { DataGrid } from "@mui/x-data-grid";
const rows = [{ id: "a", name: "Atlas", price: 12 }, { id: "b", name: "Beacon", price: 7 }, { id: "c", name: "Cedar", price: 31 }];
export default () => <div style={{ width: 600 }}><DataGrid aria-label="Products" rows={rows} columns={[{ field: "name", headerName: "Name" }, { field: "price", headerName: "Price", type: "number" }]} checkboxSelection initialState={{ pagination: { paginationModel: { pageSize: 10 } } }} pageSizeOptions={[10]}/></div>;
//# datepicker
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import dayjs from "dayjs";
export default () => <LocalizationProvider dateAdapter={AdapterDayjs}><DatePicker label="Date" defaultValue={dayjs("2026-03-10")}/></LocalizationProvider>;
