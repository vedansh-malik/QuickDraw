import React, { useLayoutEffect, useState, useEffect, useRef, useCallback } from "react";
import rough from "roughjs/bin/rough";
import {
  RectangleHorizontal, Circle, Diamond, ArrowRight, Minus, Pencil,
  Undo2, Redo2, MousePointer2, Type, Image as ImageIcon, Eraser,
  Frame, Code, Wand2, MoreHorizontal, Menu, FolderOpen, Download,
  Image as ImageIcon2, Users, Zap, Search, HelpCircle, Trash2,
  Github, Twitter, MessageCircle, AlignLeft, AlignCenter, AlignRight,
  ArrowUp, ArrowDown, Square, Minus as MinusIcon, Hand, Share2, Globe, Link
} from "lucide-react";

const generator = rough.generator();

// --- MATH & HELPERS ---
const nearPoint = (x: number, y: number, x1: number, y1: number, name: string) => Math.abs(x - x1) < 10 && Math.abs(y - y1) < 10 ? name : null;
const distance = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.sqrt(Math.pow(a.x - b.x, 2) + Math.pow(a.y - b.y, 2));

const positionWithinElement = (x: number, y: number, element: any) => {
  const { type, x1, y1, x2, y2 } = element;
  const minX = Math.min(x1, x2), maxX = Math.max(x1, x2), minY = Math.min(y1, y2), maxY = Math.max(y1, y2);

  // 1. Resize Handles
  const tl = nearPoint(x, y, minX, minY, "tl");
  const tr = nearPoint(x, y, maxX, minY, "tr");
  const bl = nearPoint(x, y, minX, maxY, "bl");
  const br = nearPoint(x, y, maxX, maxY, "br");
  if (["rectangle", "diamond", "circle", "image", "frame", "embed"].includes(type) && (tl || tr || bl || br)) return tl || tr || bl || br;

  // 2. Inside Check
  let inside = false;
  if (type === "line" || type === "arrow") {
      const a = { x: x1, y: y1 }, b = { x: x2, y: y2 }, c = { x, y };
      const offset = distance(a, b) - (distance(a, c) + distance(b, c));
      if (Math.abs(offset) < 2) inside = true;
  } else if (type === "pencil") {
      inside = element.points.some((p:any) => distance({x,y}, p) < 5);
  } else {
      inside = x >= minX && x <= maxX && y >= minY && y <= maxY;
  }
  return inside ? "inside" : null;
};

const getArrowHeads = (x1: number, y1: number, x2: number, y2: number) => {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const arrowLength = 20;
  return {
    x3: x2 - arrowLength * Math.cos(angle - Math.PI / 6),
    y3: y2 - arrowLength * Math.sin(angle - Math.PI / 6),
    x4: x2 - arrowLength * Math.cos(angle + Math.PI / 6),
    y4: y2 - arrowLength * Math.sin(angle + Math.PI / 6)
  };
};

// --- WATERMARK COMPONENT ---
const Watermark = () => (
    <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 40, fontFamily: "'Virgil', 'Comic Sans MS', cursive", color: "#868e96", overflow: "hidden" }}>
        
        {/* Top Left Arrow */}
        <div style={{ position: "absolute", top: 100, left: 60 }}>
            <svg width="150" height="100" style={{position:"absolute", top: -70, left: -60}}>
                <path d="M 50 80 Q 20 60 20 20" fill="none" stroke="currentColor" strokeWidth="1" />
                <path d="M 15 25 L 20 20 L 25 25" fill="none" stroke="currentColor" strokeWidth="1" />
            </svg>
            <div style={{ fontSize: 12 }}>Export, preferences, languages, ...</div>
        </div>

        {/* Top Center Arrow */}
        <div style={{ position: "absolute", top: 120, left: "55%" }}>
            <svg width="100" height="100" style={{position:"absolute", top: -70, left: 20}}>
                 <path d="M 20 80 Q 60 50 50 20" fill="none" stroke="currentColor" strokeWidth="1" />
                 <path d="M 45 25 L 50 20 L 55 25" fill="none" stroke="currentColor" strokeWidth="1" />
            </svg>
            <div style={{ fontSize: 14 }}>Pick a tool &<br/>Start drawing!</div>
        </div>

        {/* Center Content */}
        <div style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)", textAlign: "center" }}>
             <h1 style={{ fontSize: 48, fontWeight: "bold", margin: 0, color: "#6366f1" }}>Excalidraw</h1>
             <p style={{ margin: "10px 0 30px", fontSize: 16 }}>Did you want to go to the <span style={{color:"#6366f1", cursor:"pointer", pointerEvents:"auto"}}>Excalidraw+</span> instead?</p>
             
             <div style={{ display: "flex", flexDirection: "column", gap: 8, alignItems: "center", fontSize: 14 }}>
                 <div style={{display:"flex", gap: 30}}><span style={{display:"flex", alignItems:"center", gap:6}}><FolderOpen size={14}/> Open</span> <span style={{opacity:0.6, fontSize:12, fontFamily:"sans-serif"}}>Ctrl+O</span></div>
                 <div style={{display:"flex", gap: 30}}><span style={{display:"flex", alignItems:"center", gap:6}}><HelpCircle size={14}/> Help</span> <span style={{opacity:0.6, fontSize:12, fontFamily:"sans-serif"}}>?</span></div>
                 <div style={{display:"flex", gap: 30}}><span style={{display:"flex", alignItems:"center", gap:6}}><Users size={14}/> Live collaboration...</span></div>
             </div>
        </div>

        {/* Center Top Hint */}
        <div style={{ position: "absolute", top: 70, left: "50%", transform: "translateX(-50%)", fontSize: 12, opacity: 0.5 }}>
            To move canvas, hold <span style={{background:"#eee", padding:"2px 4px", borderRadius:4}}>Wheel</span> or <span style={{background:"#eee", padding:"2px 4px", borderRadius:4}}>Space</span> while dragging, or use the hand tool
        </div>

        {/* Bottom Right Arrow */}
        <div style={{ position: "absolute", bottom: 60, right: 60, textAlign: "right" }}>
             <div style={{ fontSize: 14 }}>Shortcuts &<br/>help</div>
             <svg width="100" height="60" style={{position:"absolute", bottom: -40, right: -20}}>
                 <path d="M 20 20 Q 80 20 80 50" fill="none" stroke="currentColor" strokeWidth="1" />
                 <path d="M 75 45 L 80 50 L 85 45" fill="none" stroke="currentColor" strokeWidth="1" />
            </svg>
        </div>
    </div>
);

const App = () => {
  // --- STATE ---
  const [elements, setElements] = useState<any[]>([]);
  const [tool, setTool] = useState<string>("selection");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [canvasBg, setCanvasBg] = useState("#ffffff");
  const [camera, setCamera] = useState({ x: 0, y: 0, z: 1 });
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [laserPath, setLaserPath] = useState<{x: number, y: number}[]>([]);
  
  // History
  const [history, setHistory] = useState<any[][]>([[]]);
  const [historyStep, setHistoryStep] = useState(0);

  // Styling
  const [strokeColor, setStrokeColor] = useState("#000000");
  const [bgColor, setBgColor] = useState("transparent");
  const [strokeWidth, setStrokeWidth] = useState(1);
  const [strokeStyle, setStrokeStyle] = useState("solid");
  const [roughness, setRoughness] = useState(1);
  const [edges, setEdges] = useState("sharp");
  const [opacity, setOpacity] = useState(100);
  const [fontFamily, setFontFamily] = useState("Virgil");
  const [fontSize, setFontSize] = useState(24);
  const [textAlign, setTextAlign] = useState("left");

  // --- REFS (INTERACTION LOGIC) ---
  const interaction = useRef({
    action: "none", 
    selectedElement: null as any,
    offsetX: 0, offsetY: 0,
    resizePosition: null as string | null,
    startX: 0, startY: 0
  });

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textAreaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const sceneInputRef = useRef<HTMLInputElement>(null);

  // --- ELEMENT CREATION ---
  const createElement = (id: string, x1: number, y1: number, x2: number, y2: number, type: string, points?: any, text?: string, image?: any, link?: string) => {
    const opts = { stroke: strokeColor, fill: bgColor === "transparent" ? undefined : bgColor, strokeWidth, roughness, bowing: edges === "round" ? 6 : 1, fillStyle: "hachure", strokeLineDash: strokeStyle === "dashed" ? [10, 10] : strokeStyle === "dotted" ? [5, 10] : undefined };
    let roughElement = null;
    const minX = Math.min(x1, x2), maxX = Math.max(x1, x2), minY = Math.min(y1, y2), maxY = Math.max(y1, y2);

    switch (type) {
      case "line": roughElement = generator.line(x1, y1, x2, y2, opts); break;
      case "rectangle": roughElement = generator.rectangle(minX, minY, maxX - minX, maxY - minY, opts); break;
      case "diamond": roughElement = generator.polygon([[minX + (maxX-minX)/2, minY], [maxX, minY + (maxY-minY)/2], [minX + (maxX-minX)/2, maxY], [minX, minY + (maxY-minY)/2]], opts); break;
      case "circle": roughElement = generator.circle(minX + (maxX-minX)/2, minY + (maxY-minY)/2, Math.max(maxX-minX, maxY-minY), opts); break;
      case "arrow":
          let p1 = { x: x1, y: y1 }; let p2 = { x: x2, y: y2 }; let control = { x: (x1 + x2) / 2, y: (y1 + y2) / 2 };
          if (points && points.length === 3) { p1 = points[0]; control = points[1]; p2 = points[2]; } else { points = [p1, control, p2]; }
          const curve = generator.curve([ [p1.x, p1.y], [control.x, control.y], [p2.x, p2.y] ], { ...opts, roughness: 1 });
          const arrow = getArrowHeads(control.x, control.y, p2.x, p2.y);
          const arrowShape = generator.linearPath([[arrow.x3, arrow.y3], [p2.x, p2.y], [arrow.x4, arrow.y4]], { ...opts, roughness: 1 });
          roughElement = [curve, arrowShape];
          break;
      case "pencil": roughElement = generator.linearPath(points.map((p:any)=>[p.x,p.y]), opts); break;
      case "text": return { id, x1, y1, x2, y2, type, text: text || "", stroke: strokeColor, fontSize, fontFamily, textAlign, opacity };
      case "image": return { id, x1, y1, x2, y2, type, image, opacity };
      case "frame": roughElement = generator.rectangle(minX, minY, maxX - minX, maxY - minY, { roughness: 0, stroke: "#bbb", strokeWidth: 2 }); break;
      case "embed": roughElement = generator.rectangle(minX, minY, maxX - minX, maxY - minY, { roughness: 0.5, bowing: 0, stroke: "#888" }); 
         return { id, x1, y1, x2, y2, type, link, roughElement, opacity };
    }
    return { id, x1, y1, x2, y2, type, points, roughElement, stroke: strokeColor, fill: bgColor, strokeWidth, roughness, opacity, strokeStyle, edges };
  };

  const screenToWorld = (sx: number, sy: number) => ({ x: (sx - camera.x) / camera.z, y: (sy - camera.y) / camera.z });

  // --- MOUSE HANDLERS ---
  const handleMouseDown = (e: React.MouseEvent) => {
    if (interaction.current.action === "writing") return;
    
    // Middle Click or Hand Tool = Pan
    if (tool === "hand" || e.button === 1) {
        interaction.current.action = "panning";
        interaction.current.startX = e.clientX;
        interaction.current.startY = e.clientY;
        return;
    }

    if (tool === "laser") {
        interaction.current.action = "lasering";
        setLaserPath([{ x: screenToWorld(e.clientX, e.clientY).x, y: screenToWorld(e.clientX, e.clientY).y }]);
        return;
    }

    const { x, y } = screenToWorld(e.clientX, e.clientY);

    if (tool === "eraser") {
        interaction.current.action = "erasing";
        const found = elements.find(el => positionWithinElement(x, y, el));
        if (found) {
            const newEls = elements.filter(el => el.id !== found.id);
            setElements(newEls);
            setHistory([...history.slice(0, historyStep + 1), newEls]);
            setHistoryStep(historyStep + 1);
        }
        return;
    }

    if (tool === "selection") {
        let found = null;
        if (selectedId) {
            const el = elements.find(el => el.id === selectedId);
            if (el) {
                const handle = positionWithinElement(x, y, el);
                if (handle && handle !== "inside") {
                    interaction.current = { ...interaction.current, action: "resizing", selectedElement: el, resizePosition: handle };
                    return;
                }
            }
        }
        for (let i = elements.length - 1; i >= 0; i--) {
            const pos = positionWithinElement(x, y, elements[i]);
            if (pos) { found = { element: elements[i], pos }; break; }
        }

        if (found) {
            if (found.element.type === "embed" && (e.ctrlKey || e.metaKey)) { window.open(found.element.link, '_blank'); return; }
            setSelectedId(found.element.id);
            interaction.current = {
                action: "moving",
                selectedElement: found.element,
                offsetX: x - found.element.x1, // Ref-based offset for smoothness
                offsetY: y - found.element.y1,
                resizePosition: null, startX: 0, startY: 0
            };
            setStrokeColor(found.element.stroke || "#000"); setBgColor(found.element.fill || "transparent");
        } else {
            setSelectedId(null);
            interaction.current.action = "none";
        }
    } else {
        const id = elements.length.toString();
        const newEl = createElement(id, x, y, x, y, tool, tool === "pencil" ? [{x,y}] : undefined);
        setElements(prev => [...prev, newEl]);
        setSelectedId(id);
        interaction.current = { action: tool === "text" ? "writing" : "drawing", selectedElement: newEl, offsetX: 0, offsetY: 0, resizePosition: null, startX: 0, startY: 0 };
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    const { action, selectedElement, offsetX, offsetY, resizePosition, startX } = interaction.current;
    const { x, y } = screenToWorld(e.clientX, e.clientY);

    if (action === "panning") {
        setCamera(prev => ({ ...prev, x: prev.x + (e.clientX - interaction.current.startX), y: prev.y + (e.clientY - interaction.current.startY) }));
        interaction.current.startX = e.clientX; interaction.current.startY = e.clientY;
        return;
    }

    if (action === "lasering") {
        setLaserPath(prev => [...prev, { x, y }].slice(-30));
        return;
    }

    if (action === "erasing") {
        const found = elements.find(el => positionWithinElement(x, y, el));
        if (found) {
             const newEls = elements.filter(el => el.id !== found.id);
             setElements(newEls);
        }
        return;
    }

    if (canvasRef.current) {
         if (tool === "hand" || action === "panning") canvasRef.current.style.cursor = action === "panning" ? "grabbing" : "grab";
         else if (tool === "selection") {
             const el = elements.find(el => positionWithinElement(x, y, el));
             canvasRef.current.style.cursor = el ? "move" : "default";
         } else canvasRef.current.style.cursor = "crosshair";
    }

    if (action === "none" || !selectedElement) return;

    if (action === "moving") {
        const { id, x1, y1, x2, y2, type, points } = selectedElement;
        const w = x2 - x1; const h = y2 - y1;
        const newX1 = x - offsetX; const newY1 = y - offsetY;
        
        const updated = createElement(id, newX1, newY1, newX1 + w, newY1 + h, type, points, selectedElement.text, selectedElement.image, selectedElement.link);
        
        if (type === "pencil" || type === "arrow") {
            const dx = newX1 - x1; const dy = newY1 - y1;
            updated.points = points.map((p:any) => ({ x: p.x + dx, y: p.y + dy }));
        }
        interaction.current.selectedElement = updated;
        setElements(prev => prev.map(el => el.id === id ? updated : el));
    } 
    else if (action === "resizing") {
        const { id, type, x1, y1, x2, y2 } = selectedElement;
        let nx1 = x1, ny1 = y1, nx2 = x2, ny2 = y2;
        if (resizePosition === "tl") { nx1 = x; ny1 = y; }
        if (resizePosition === "tr") { nx2 = x; ny1 = y; }
        if (resizePosition === "bl") { nx1 = x; ny2 = y; }
        if (resizePosition === "br") { nx2 = x; ny2 = y; }
        
        const updated = createElement(id, nx1, ny1, nx2, ny2, type, selectedElement.points, undefined, selectedElement.image, selectedElement.link);
        interaction.current.selectedElement = updated;
        setElements(prev => prev.map(el => el.id === id ? updated : el));
    }
    else if (action === "drawing") {
        const { id, x1, y1, type } = selectedElement;
        let updated;
        if (type === "pencil") {
             const newPoints = [...selectedElement.points, { x, y }];
             updated = createElement(id, 0, 0, 0, 0, type, newPoints);
        } else {
             updated = createElement(id, x1, y1, x, y, type);
        }
        interaction.current.selectedElement = updated;
        setElements(prev => prev.map(el => el.id === id ? updated : el));
    }
  };

  const handleMouseUp = () => {
    if (interaction.current.action === "writing") return;
    if (["drawing", "moving", "resizing", "erasing"].includes(interaction.current.action)) {
        const nh = history.slice(0, historyStep + 1);
        nh.push(elements);
        setHistory(nh);
        setHistoryStep(nh.length - 1);
    }
    interaction.current.action = "none";
    interaction.current.selectedElement = null;
    setLaserPath([]);
  };

  // --- RENDERING ---
  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = canvasBg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.translate(camera.x, camera.y);
    ctx.scale(camera.z, camera.z);
    const rc = rough.canvas(canvas);

    // Frame Logic
    const frameElements = elements.filter(el => el.type === "frame");
    const elementsInsideFrames = new Set();
    frameElements.forEach(f => elements.forEach(el => { if (el.id !== f.id && isInsideFrame(el, f)) elementsInsideFrames.add(el.id); }));

    const drawEl = (el: any) => {
        ctx.globalAlpha = (el.opacity || 100) / 100;
        if (el.type === "text") {
            const f = el.fontFamily === "Monospace" ? "monospace" : el.fontFamily === "Helvetica" ? "sans-serif" : "Virgil, sans-serif";
            ctx.font = `${el.fontSize || 24}px ${f}`; ctx.fillStyle = el.stroke; ctx.textBaseline = "top"; ctx.textAlign = el.textAlign || "left";
            ctx.fillText(el.text, el.x1, el.y1);
        } else if (el.type === "image" && el.image) {
            ctx.drawImage(el.image, el.x1, el.y1, el.x2-el.x1, el.y2-el.y1);
        } else if (el.type === "embed") {
             rc.draw(el.roughElement);
             try {
                const url = new URL(el.link); ctx.font = "16px sans-serif"; ctx.fillStyle = "#333"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
                const w = Math.abs(el.x2-el.x1); const h = Math.abs(el.y2-el.y1);
                ctx.fillText(url.hostname, Math.min(el.x1,el.x2) + w/2, Math.min(el.y1,el.y2) + h/2);
                ctx.strokeStyle = "#007bff"; ctx.lineWidth = 1.5; ctx.beginPath(); 
                ctx.strokeRect(Math.min(el.x1,el.x2)+w-24, Math.min(el.y1,el.y2)+8+3, 10, 10);
                ctx.stroke();
             } catch(e) {}
        } else if (el.roughElement) {
             if (Array.isArray(el.roughElement)) el.roughElement.forEach(s => rc.draw(s)); else rc.draw(el.roughElement);
             if (el.type === "frame") { ctx.font = "14px sans-serif"; ctx.fillStyle = "#888"; ctx.textBaseline = "bottom"; ctx.textAlign = "left"; ctx.fillText("Frame", el.x1, el.y1 - 4); }
        }
        ctx.globalAlpha = 1;
    };

    elements.forEach(el => { if (el.type !== "frame" && !elementsInsideFrames.has(el.id)) drawEl(el); });
    frameElements.forEach(f => {
        drawEl(f);
        ctx.save(); ctx.beginPath();
        ctx.rect(Math.min(f.x1, f.x2), Math.min(f.y1, f.y2), Math.abs(f.x2-f.x1), Math.abs(f.y2-f.y1)); ctx.clip();
        elements.forEach(el => { if (el.id !== f.id && isInsideFrame(el, f)) drawEl(el); });
        ctx.restore();
    });

    if (laserPath.length > 1) {
      ctx.beginPath(); ctx.moveTo(laserPath[0].x, laserPath[0].y);
      for (let i = 1; i < laserPath.length; i++) ctx.lineTo(laserPath[i].x, laserPath[i].y);
      ctx.strokeStyle = "rgba(255, 0, 0, 0.6)"; ctx.lineWidth = 6 / camera.z; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.stroke();
    }

    if (selectedId) {
        const el = elements.find(e => e.id === selectedId);
        if (el) {
            const minX = Math.min(el.x1, el.x2), maxX = Math.max(el.x1, el.x2);
            const minY = Math.min(el.y1, el.y2), maxY = Math.max(el.y1, el.y2);
            ctx.strokeStyle = "#8b5cf6"; ctx.lineWidth = 1/camera.z;
            ctx.strokeRect(minX - 8/camera.z, minY - 8/camera.z, (maxX-minX)+16/camera.z, (maxY-minY)+16/camera.z);
            const sz = 8/camera.z;
            const drawH = (cx:number, cy:number) => { ctx.fillStyle="white"; ctx.fillRect(cx-sz/2, cy-sz/2, sz, sz); ctx.strokeRect(cx-sz/2, cy-sz/2, sz, sz); };
            drawH(minX-8/camera.z, minY-8/camera.z); drawH(maxX+8/camera.z, minY-8/camera.z);
            drawH(minX-8/camera.z, maxY+8/camera.z); drawH(maxX+8/camera.z, maxY+8/camera.z);
        }
    }
    ctx.restore();
  }, [elements, selectedId, camera, canvasBg, laserPath]);

  // --- ACTIONS ---
  const handleUpdateStyle = (key: string, val: any) => {
     if(key==="stroke") setStrokeColor(val); if(key==="fill") setBgColor(val); if(key==="strokeWidth") setStrokeWidth(val);
     if(selectedId) setElements(prev => prev.map(el => el.id===selectedId ? {...createElement(el.id,el.x1,el.y1,el.x2,el.y2,el.type,el.points,el.text,el.image,el.link), [key]:val} : el));
  };
  const handleWebEmbedClick = () => { const url = prompt("Enter URL:"); if (url) { const vx = -camera.x/camera.z + 100; const vy = -camera.y/camera.z + 100; setElements(prev=>[...prev, createElement(elements.length.toString(), vx, vy, vx+400, vy+250, "embed", undefined, undefined, undefined, url)]); setTool("selection"); setIsDropdownOpen(false); } };
  const handleFile = (e: any) => { const f=e.target.files[0]; if(f){ const r=new FileReader(); r.onload=(ev)=>{const img=new Image(); img.src=ev.target?.result as string; img.onload=()=>{const id=elements.length.toString(); const vx=-camera.x/camera.z+100; const vy=-camera.y/camera.z+100; setElements(prev=>[...prev, createElement(id,vx,vy,vx+400,vy+(400*(img.height/img.width)),"image",undefined,undefined,img)]); setTool("selection");}}; r.readAsDataURL(f);} };
  const handleSave = () => { const b=new Blob([JSON.stringify({elements,appState:{bg:canvasBg}})],{type:"application/json"}); const a=document.createElement("a"); a.href=URL.createObjectURL(b); a.download="drawing.json"; a.click(); };
  const handleOpen = () => sceneInputRef.current?.click();
  const handleSceneLoad = (e:any) => { const f=e.target.files[0]; if(f){const r=new FileReader(); r.onload=(ev)=>setElements(JSON.parse(ev.target?.result as string).elements); r.readAsText(f);} };
  const handleExport = () => { if(canvasRef.current){const l=document.createElement("a"); l.download="canvas.png"; l.href=canvasRef.current.toDataURL("image/png"); l.click();} };
  const undo = () => { if(historyStep > 0) { setElements(history[historyStep - 1]); setHistoryStep(prev => prev - 1); }};
  const redo = () => { if(historyStep < history.length - 1) { setElements(history[historyStep + 1]); setHistoryStep(prev => prev + 1); }};

  const isTextSelected = tool === "text" || (selectedId && elements.find(e=>e.id===selectedId)?.type === "text");
  const isShapeSelected = ["rectangle", "diamond", "circle", "arrow", "line"].includes(tool) || (selectedId && ["rectangle", "diamond", "circle", "arrow", "line"].includes(elements.find(e=>e.id===selectedId)?.type));

  return (
    <div style={{ width: "100vw", height: "100vh", background: canvasBg, overflow: "hidden" }}>
      <input type="file" ref={fileInputRef} hidden accept="image/*" onChange={handleFile} />
      <input type="file" ref={sceneInputRef} hidden accept=".json" onChange={handleSceneLoad} />
      
      {/* 0. WATERMARK LAYER (Only when empty) */}
      {elements.length === 0 && <Watermark />}

      {/* 1. SIDEBAR MENU BUTTON */}
      <div style={{ position: "fixed", top: "10px", left: "10px", zIndex: 60 }}>
        <button className="tool-btn" onClick={() => setIsSidebarOpen(!isSidebarOpen)} style={{ background: isSidebarOpen ? "#e0e0ff" : "white", padding: "10px", borderRadius: "8px", boxShadow: "0 2px 5px rgba(0,0,0,0.1)" }}>
          <Menu size={20} />
        </button>
      </div>

      {/* 2. SIDEBAR PANEL */}
      {isSidebarOpen && (
        <div style={{ position: "fixed", top: "60px", left: "10px", width: "220px", background: "white", borderRadius: "8px", boxShadow: "0 2px 10px rgba(0,0,0,0.15)", padding: "8px 0", zIndex: 50, fontSize: "14px", color: "#333", display: "flex", flexDirection: "column" }}>
           <div className="sidebar-item" onClick={handleOpen}><FolderOpen size={16} /> Open <span className="shortcut">Ctrl+O</span></div>
           <div className="sidebar-item" onClick={handleSave}><Download size={16} /> Save to...</div>
           <div className="sidebar-item" onClick={handleExport}><ImageIcon2 size={16} /> Export image... <span className="shortcut">Ctrl+Shift+E</span></div>
           <div className="sidebar-item"><Users size={16} /> Live collaboration...</div>
           <div className="sidebar-item" style={{ color: "#7950f2" }}><Zap size={16} /> Command palette <span className="shortcut">Ctrl+/</span></div>
           <div className="sidebar-item"><Search size={16} /> Find on canvas <span className="shortcut">Ctrl+F</span></div>
           <div className="sidebar-item"><HelpCircle size={16} /> Help <span className="shortcut">?</span></div>
           <div className="sidebar-item" onClick={() => {if(window.confirm("Reset?")){setElements([]); setHistory([[]]); setHistoryStep(0);}}}><Trash2 size={16} /> Reset the canvas</div>
           <div className="sidebar-divider" />
           <div className="sidebar-item"><Wand2 size={16} /> Excalidraw+</div>
           <div className="sidebar-item"><Github size={16} /> GitHub</div>
           <div className="sidebar-item"><Twitter size={16} /> Follow us</div>
           <div className="sidebar-item"><MessageCircle size={16} /> Discord chat</div>
           <div className="sidebar-divider" />
           <div style={{ padding: "8px 16px" }}>
             <div style={{ marginBottom: "8px", fontWeight: 500 }}>Canvas background</div>
             <div style={{ display: "flex", gap: "8px" }}>
               {["#ffffff", "#f8f9fa", "#e6fcff", "#fffce6", "#ffe6e6"].map(c => (
                 <div key={c} onClick={() => setCanvasBg(c)} style={{ width: "20px", height: "20px", borderRadius: "4px", backgroundColor: c, cursor: "pointer", border: canvasBg === c ? "2px solid #3b82f6" : "1px solid #ddd" }} />
               ))}
             </div>
           </div>
        </div>
      )}

      {/* 3. PROPERTIES SIDEBAR */}
      {!isSidebarOpen && (
        <>
          {isTextSelected && (
            <div className="properties-panel">
                <div><div className="prop-label">Stroke</div><div style={{ display: "flex", gap: "8px" }}>{["#000000", "#e03131", "#2f9e44", "#1971c2", "#f08c00"].map(c => (<div key={c} onClick={() => handleUpdateStyle("stroke", c)} style={{ width: "24px", height: "24px", borderRadius: "4px", backgroundColor: c, cursor: "pointer", border: strokeColor === c ? "2px solid #333" : "1px solid #ddd" }} />))}</div></div>
                <div><div className="prop-label">Font family</div><div style={{ display: "flex", gap: "8px" }}><button className={`prop-btn ${fontFamily === "Virgil" ? "active" : ""}`} onClick={() => handleUpdateStyle("fontFamily", "Virgil")}>A</button><button className={`prop-btn ${fontFamily === "Helvetica" ? "active" : ""}`} onClick={() => handleUpdateStyle("fontFamily", "Helvetica")}>A</button><button className={`prop-btn ${fontFamily === "Monospace" ? "active" : ""}`} onClick={() => handleUpdateStyle("fontFamily", "Monospace")}>A</button></div></div>
                <div><div className="prop-label">Font size</div><div style={{ display: "flex", gap: "8px" }}>{[16, 24, 32, 48].map(s => <button key={s} className={`prop-btn ${fontSize === s ? "active" : ""}`} onClick={() => handleUpdateStyle("fontSize", s)}>{s === 16 ? "S" : s === 24 ? "M" : s === 32 ? "L" : "XL"}</button>)}</div></div>
                <div><div className="prop-label">Text align</div><div style={{ display: "flex", gap: "8px" }}><button className={`prop-btn ${textAlign === "left" ? "active" : ""}`} onClick={() => handleUpdateStyle("textAlign", "left")}><AlignLeft size={16} /></button><button className={`prop-btn ${textAlign === "center" ? "active" : ""}`} onClick={() => handleUpdateStyle("textAlign", "center")}><AlignCenter size={16} /></button><button className={`prop-btn ${textAlign === "right" ? "active" : ""}`} onClick={() => handleUpdateStyle("textAlign", "right")}><AlignRight size={16} /></button></div></div>
                <div><div className="prop-label">Opacity</div><input type="range" min="0" max="100" value={opacity} onChange={(e) => handleUpdateStyle("opacity", parseInt(e.target.value))} style={{ width: "100%" }} /></div>
            </div>
          )}
          {isShapeSelected && (
            <div className="properties-panel">
                <div><div className="prop-label">Stroke</div><div style={{ display: "flex", gap: "8px" }}>{["#000000", "#e03131", "#2f9e44", "#1971c2", "#f08c00"].map(c => (<div key={c} onClick={() => handleUpdateStyle("stroke", c)} style={{ width: "24px", height: "24px", borderRadius: "4px", backgroundColor: c, cursor: "pointer", border: strokeColor === c ? "2px solid #333" : "1px solid #ddd" }} />))}</div></div>
                <div><div className="prop-label">Background</div><div style={{ display: "flex", gap: "8px" }}>{["transparent", "#ffc9c9", "#b2f2bb", "#a5d8ff", "#ffec99"].map(c => (<div key={c} onClick={() => handleUpdateStyle("fill", c)} style={{ width: "24px", height: "24px", borderRadius: "4px", backgroundColor: c, cursor: "pointer", border: bgColor === c ? "2px solid #333" : "1px solid #ddd" }} />))}</div></div>
                <div><div className="prop-label">Stroke width</div><div style={{ display: "flex", gap: "8px" }}><button className={`prop-btn ${strokeWidth === 1 ? "active" : ""}`} onClick={() => handleUpdateStyle("strokeWidth", 1)}><MinusIcon size={16} strokeWidth={1} /></button><button className={`prop-btn ${strokeWidth === 2 ? "active" : ""}`} onClick={() => handleUpdateStyle("strokeWidth", 2)}><MinusIcon size={16} strokeWidth={2} /></button><button className={`prop-btn ${strokeWidth === 4 ? "active" : ""}`} onClick={() => handleUpdateStyle("strokeWidth", 4)}><MinusIcon size={16} strokeWidth={4} /></button></div></div>
                <div><div className="prop-label">Sloppiness</div><div style={{ display: "flex", gap: "8px" }}><button className={`prop-btn ${roughness === 0 ? "active" : ""}`} onClick={() => handleUpdateStyle("roughness", 0)}><Square size={16} /></button><button className={`prop-btn ${roughness === 1 ? "active" : ""}`} onClick={() => handleUpdateStyle("roughness", 1)}><Pencil size={16} /></button></div></div>
                <div><div className="prop-label">Opacity</div><input type="range" min="0" max="100" value={opacity} onChange={(e) => handleUpdateStyle("opacity", parseInt(e.target.value))} style={{ width: "100%" }} /></div>
            </div>
          )}
        </>
      )}

      {/* 4. TOOLBAR (Restored) */}
      <div className="toolbar">
        <button className={`tool-btn ${tool === "hand" ? "active" : ""}`} onClick={() => setTool("hand")} title="Hand"><Hand size={20} /></button>
        <button className={`tool-btn ${tool === "selection" ? "active" : ""}`} onClick={() => setTool("selection")} title="Selection (S)"><MousePointer2 size={20} /></button>
        <button className={`tool-btn ${tool === "rectangle" ? "active" : ""}`} onClick={() => setTool("rectangle")} title="Rectangle (R)"><RectangleHorizontal size={20} /></button>
        <button className={`tool-btn ${tool === "diamond" ? "active" : ""}`} onClick={() => setTool("diamond")} title="Diamond (D)"><Diamond size={20} /></button>
        <button className={`tool-btn ${tool === "circle" ? "active" : ""}`} onClick={() => setTool("circle")} title="Circle (C)"><Circle size={20} /></button>
        <button className={`tool-btn ${tool === "arrow" ? "active" : ""}`} onClick={() => setTool("arrow")} title="Arrow (A)"><ArrowRight size={20} /></button>
        <button className={`tool-btn ${tool === "line" ? "active" : ""}`} onClick={() => setTool("line")} title="Line (L)"><Minus size={20} /></button>
        <button className={`tool-btn ${tool === "pencil" ? "active" : ""}`} onClick={() => setTool("pencil")} title="Pencil (P)"><Pencil size={20} /></button>
        <button className={`tool-btn ${tool === "text" ? "active" : ""}`} onClick={() => setTool("text")} title="Text (T)"><Type size={20} /></button>
        <button className={`tool-btn ${tool === "image" ? "active" : ""}`} onClick={()=>fileInputRef.current?.click()} title="Image"><ImageIcon size={20} /></button>
        <button className={`tool-btn ${tool === "eraser" ? "active" : ""}`} onClick={() => setTool("eraser")} title="Eraser (E)"><Eraser size={20} /></button>
        <div className="dropdown-container" style={{ position: "relative" }}>
          <button className={`tool-btn ${isDropdownOpen ? "active" : ""}`} onClick={() => setIsDropdownOpen(!isDropdownOpen)} title="More tools"><MoreHorizontal size={20} /></button>
          {isDropdownOpen && (
            <div className="dropdown-menu" style={{ position: "absolute", top: "100%", left: 0, marginTop: "8px", background: "white", borderRadius: "8px", boxShadow: "0 4px 12px rgba(0,0,0,0.15)", padding: "8px 0", display: "flex", flexDirection: "column", minWidth: "180px", zIndex: 10 }}>
              <button className="dropdown-item" onClick={() => { setTool("frame"); setIsDropdownOpen(false); }} style={dropdownItemStyle}><Frame size={18} style={{ marginRight: "8px" }} /> Frame tool</button>
              <button className="dropdown-item" onClick={handleWebEmbedClick} style={dropdownItemStyle}><Code size={18} style={{ marginRight: "8px" }} /> Web Embed</button>
              <button className="dropdown-item" onClick={() => { setTool("laser"); setIsDropdownOpen(false); }} style={dropdownItemStyle}><Wand2 size={18} style={{ marginRight: "8px" }} /> Laser pointer</button>
            </div>
          )}
        </div>
      </div>

      {/* 5. SHARE BUTTON */}
      <div style={{ position: "fixed", top: 10, right: 10, zIndex: 60 }}>
          <button onClick={() => setIsShareModalOpen(true)} style={{ background: "#6366f1", color: "white", padding: "8px 16px", borderRadius: 6, border: "none", boxShadow: "0 2px 5px rgba(0,0,0,0.1)", display: "flex", gap: 8, alignItems: "center", cursor: "pointer" }}>
              <Share2 size={16} /> Share
          </button>
      </div>

      {/* MODAL */}
      {isShareModalOpen && (
          <div style={{position:"fixed",top:0,left:0,width:"100%",height:"100%",background:"rgba(0,0,0,0.4)",zIndex:100,display:"flex",justifyContent:"center",alignItems:"center"}} onClick={()=>setIsShareModalOpen(false)}>
              <div style={{background:"white",borderRadius:10,padding:24,width:400,textAlign:"center"}} onClick={e=>e.stopPropagation()}>
                  <h3 style={{color:"#5f3dc4",display:"flex",justifyContent:"center",gap:8}}><Globe size={20}/> Live Collaboration</h3>
                  <button style={{background:"#5f3dc4",color:"white",border:"none",padding:"10px 20px",borderRadius:6,marginTop:20,display:"flex",alignItems:"center",justifyContent:"center",gap:8,width:"100%"}}><Zap size={16}/> Start Session</button>
                  <div style={{margin:"20px 0",height:1,background:"#eee"}}/>
                  <button style={{background:"#5f3dc4",color:"white",border:"none",padding:"10px 20px",borderRadius:6,display:"flex",alignItems:"center",justifyContent:"center",gap:8,width:"100%"}}><Link size={16}/> Export Link</button>
              </div>
          </div>
      )}
      
      {/* 6. BOTTOM BAR */}
      <div className="bottom-bar">
         <div className="control-panel">
            <button className="tool-btn" onClick={() => setCamera(p => ({...p, z: p.z - 0.1}))}>-</button>
            <span style={{ fontSize: "14px", padding: "0 10px", minWidth: "50px", textAlign: "center" }}>{Math.round(camera.z * 100)}%</span>
            <button className="tool-btn" onClick={() => setCamera(p => ({...p, z: p.z + 0.1}))}>+</button>
         </div>
         <div className="control-panel" style={{ marginLeft: "10px" }}>
            <button className="tool-btn" onClick={undo}><Undo2 size={20} /></button>
            <button className="tool-btn" onClick={redo}><Redo2 size={20} /></button>
         </div>
      </div>
      
      {/* BOTTOM RIGHT HELP BUTTON (For Watermark to point to) */}
      <div style={{ position: "fixed", bottom: 12, right: 12, zIndex: 50 }}>
          <button style={{ background: "#ececf4", border: "none", padding: 10, borderRadius: 8, cursor: "pointer", boxShadow: "0 2px 5px rgba(0,0,0,0.1)" }}>
             <HelpCircle size={20} color="#333" />
          </button>
      </div>

      {/* CANVAS */}
      <canvas ref={canvasRef} width={window.innerWidth} height={window.innerHeight} onMouseDown={handleMouseDown} onMouseMove={handleMouseMove} onMouseUp={handleMouseUp} style={{ display: "block", cursor: "default" }} />
      
      {interaction.current.action === "writing" && (
          <textarea ref={textAreaRef} style={{ position: "fixed", top: 100, left: 100, zIndex: 9999 }} onBlur={(e) => {
              const val = e.target.value;
              const { id, x1, y1 } = interaction.current.selectedElement;
              if (val.trim() !== "") setElements(prev => prev.map(el => el.id===id ? {...el, text: val} : el));
              else setElements(prev => prev.filter(el => el.id !== id));
              interaction.current.action = "none"; interaction.current.selectedElement = null;
          }} autoFocus/>
      )}

      <style>{`
        .sidebar-item { display: flex; align-items: center; gap: 10px; padding: 8px 16px; cursor: pointer; transition: background 0.2s; }
        .sidebar-item:hover { background-color: #f1f5f9; }
        .shortcut { margin-left: auto; font-size: 11px; color: #888; }
        .sidebar-divider { height: 1px; background-color: #e5e7eb; margin: 8px 0; }
        .properties-panel { position: fixed; top: 100px; left: 10px; width: 220px; background: white; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.15); padding: 16px; z-index: 40; display: flex; flex-direction: column; gap: 16px; }
        .prop-label { font-size: 11px; color: #666; margin-bottom: 4px; }
        .prop-btn { width: 32px; height: 32px; border: 1px solid #ddd; background: white; border-radius: 6px; cursor: pointer; display: flex; align-items: center; justify-content: center; }
        .prop-btn:hover { background-color: #f8f9fa; }
        .prop-btn.active { background-color: #e0e7ff; border-color: #6366f1; color: #4338ca; }
        .toolbar { position: fixed; top: 10px; left: 50%; transform: translateX(-50%); background: white; padding: 6px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); display: flex; gap: 4px; z-index: 50; }
        .tool-btn { background: transparent; border: none; padding: 8px; border-radius: 6px; cursor: pointer; display: flex; align-items: center; justify-content: center; color: #555; transition: background 0.2s; }
        .tool-btn:hover { background: #f1f3f5; }
        .tool-btn.active { background: #e0e0ff; color: #5f3dc4; }
        .bottom-bar { position: fixed; bottom: 12px; left: 12px; z-index: 50; display: flex; }
        .control-panel { background: white; padding: 4px; border-radius: 6px; box-shadow: 0 2px 6px rgba(0,0,0,0.1); display: flex; alignItems: center; }
      `}</style>
    </div>
  );
};

const dropdownItemStyle = { display: "flex", alignItems: "center", padding: "8px 12px", border: "none", background: "transparent", cursor: "pointer", width: "100%", textAlign: "left" as const, fontSize: "14px", color: "#333" };

export default App;