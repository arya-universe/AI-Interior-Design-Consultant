import React, { useState, useCallback } from 'react';
import CompareSlider from './components/CompareSlider';
import ChatInterface from './components/ChatInterface';
import { generateRoomDesign, analyzeRoom } from './services/geminiService';
import { DesignState, StyleOption } from './types';

// Pre-defined styles for the carousel
const STYLE_OPTIONS: StyleOption[] = [
  {
    id: 'mid-century',
    name: 'Mid-Century',
    description: 'Organic curves and clean lines',
    promptSuffix: 'in Mid-Century Modern style, with teak wood furniture, tapered legs, organic curves, and a warm earthy color palette',
    thumbnail: 'https://picsum.photos/seed/midcen/100/100'
  },
  {
    id: 'scandinavian',
    name: 'Scandinavian',
    description: 'Bright, airy, and functional',
    promptSuffix: 'in Scandinavian style, minimalistic, bright white walls, light wood floors, cozy textiles, and functional furniture',
    thumbnail: 'https://picsum.photos/seed/scan/100/100'
  },
  {
    id: 'industrial',
    name: 'Industrial',
    description: 'Raw materials and exposed structure',
    promptSuffix: 'in Industrial style, exposed brick, metal accents, leather furniture, concrete textures, and raw finishes',
    thumbnail: 'https://picsum.photos/seed/indus/100/100'
  },
  {
    id: 'bohemian',
    name: 'Bohemian',
    description: 'Eclectic, colorful, and patterned',
    promptSuffix: 'in Bohemian style, eclectic mix of patterns, many plants, rattan furniture, layered rugs, and warm ambient lighting',
    thumbnail: 'https://picsum.photos/seed/boho/100/100'
  },
    {
    id: 'minimalist',
    name: 'Minimalist',
    description: 'Clean, monochromatic, clutter-free',
    promptSuffix: 'in ultra-Minimalist style, monochromatic color scheme, hidden storage, clean geometric lines, and decluttered space',
    thumbnail: 'https://picsum.photos/seed/min/100/100'
  }
];

const App: React.FC = () => {
  const [designState, setDesignState] = useState<DesignState>({
    originalImage: null,
    generatedImage: null,
    currentStyle: null,
    isGenerating: false,
  });
  const [analysis, setAnalysis] = useState<string>("");

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64 = reader.result as string;
        setDesignState({
          originalImage: base64,
          generatedImage: null, // Reset generation
          currentStyle: null,
          isGenerating: false,
        });
        
        // Analyze the room immediately upon upload
        analyzeRoom(base64).then(setAnalysis);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleStyleSelect = async (style: StyleOption) => {
    if (!designState.originalImage || designState.isGenerating) return;

    setDesignState(prev => ({ ...prev, isGenerating: true, currentStyle: style.id }));

    try {
      const newImage = await generateRoomDesign(
        designState.originalImage,
        style.promptSuffix
      );
      setDesignState(prev => ({
        ...prev,
        generatedImage: newImage,
        isGenerating: false,
      }));
    } catch (error) {
      console.error("Generation failed", error);
      setDesignState(prev => ({ ...prev, isGenerating: false }));
      alert("Failed to generate design. Please try again.");
    }
  };

  const handleRefineDesign = async (prompt: string) => {
    if (!designState.originalImage && !designState.generatedImage) return;

    const sourceImage = designState.generatedImage || designState.originalImage;
    if (!sourceImage) return;

    setDesignState(prev => ({ ...prev, isGenerating: true }));
    
    try {
        // We use the LAST generated image (or original) as the base for refinement
        const newImage = await generateRoomDesign(
            sourceImage, 
            prompt // Direct user prompt like "Make the rug blue"
        );

        setDesignState(prev => ({
            ...prev,
            generatedImage: newImage,
            isGenerating: false
        }));
    } catch (error) {
        console.error("Refinement failed", error);
        setDesignState(prev => ({...prev, isGenerating: false}));
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      
      {/* Left/Top Panel: Visualizer */}
      <div className="lg:w-2/3 w-full h-[50vh] lg:h-screen bg-slate-100 relative flex flex-col">
        
        {/* Header / Upload Area */}
        {!designState.originalImage ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center border-b lg:border-r border-slate-200">
            <div className="max-w-md w-full bg-white p-8 rounded-2xl shadow-xl">
               <div className="w-16 h-16 bg-accent/10 rounded-full flex items-center justify-center mx-auto mb-6">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8 text-accent">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                </svg>
               </div>
               <h1 className="text-2xl font-bold text-slate-900 mb-2">Interior Design Consultant</h1>
               <p className="text-slate-600 mb-6">Upload a photo of your room to instantly visualize new styles and get shopping advice.</p>
               
               <label className="block w-full cursor-pointer group">
                  <div className="w-full py-3 px-4 bg-accent text-white rounded-lg font-medium text-center group-hover:bg-blue-600 transition-colors">
                    Upload Room Photo
                  </div>
                  <input 
                    type="file" 
                    accept="image/*" 
                    className="hidden" 
                    onChange={handleImageUpload}
                  />
               </label>
               <p className="text-xs text-slate-400 mt-4">Supported formats: JPG, PNG. Max 5MB.</p>
            </div>
          </div>
        ) : (
          // Visualizer
          <div className="flex-1 relative bg-black">
             {designState.generatedImage ? (
                 <CompareSlider 
                    beforeImage={designState.originalImage} 
                    afterImage={designState.generatedImage} 
                 />
             ) : (
                 <img 
                    src={designState.originalImage} 
                    alt="Original" 
                    className="w-full h-full object-contain"
                 />
             )}
             
             {/* Reset Button */}
             <button 
               onClick={() => setDesignState({ originalImage: null, generatedImage: null, currentStyle: null, isGenerating: false })}
               className="absolute top-4 left-4 z-30 bg-white/90 hover:bg-white text-slate-800 p-2 rounded-full shadow-lg backdrop-blur-sm transition-colors"
               title="Upload new image"
             >
               <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                 <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
               </svg>
             </button>

             {/* Loading Overlay */}
             {designState.isGenerating && (
                <div className="absolute inset-0 z-40 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center text-white">
                   <div className="w-12 h-12 border-4 border-white/30 border-t-white rounded-full animate-spin mb-4"></div>
                   <p className="font-medium text-lg animate-pulse">Designing your space...</p>
                   <p className="text-sm text-white/70 mt-2">Applying {designState.currentStyle || "changes"}</p>
                </div>
             )}
             
             {/* Style Selector - Overlay at bottom of visualizer area */}
             <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-black/80 to-transparent z-30">
                <p className="text-white text-sm font-medium mb-3 shadow-sm">Choose a Style Reimagination:</p>
                <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide snap-x">
                  {STYLE_OPTIONS.map((style) => (
                    <button
                      key={style.id}
                      onClick={() => handleStyleSelect(style)}
                      disabled={designState.isGenerating}
                      className={`
                        flex-shrink-0 w-24 group snap-start focus:outline-none
                        ${designState.currentStyle === style.id ? 'opacity-100' : 'opacity-80 hover:opacity-100'}
                      `}
                    >
                      <div className={`
                        h-16 w-full rounded-lg overflow-hidden border-2 mb-2 transition-all
                        ${designState.currentStyle === style.id ? 'border-accent ring-2 ring-accent/50 scale-105' : 'border-white/30 group-hover:border-white'}
                      `}>
                        <img src={style.thumbnail} alt={style.name} className="w-full h-full object-cover" />
                      </div>
                      <span className="text-xs text-white block text-center drop-shadow-md font-medium truncate">
                        {style.name}
                      </span>
                    </button>
                  ))}
                </div>
             </div>
          </div>
        )}
      </div>

      {/* Right/Bottom Panel: Consultant Chat & Context */}
      <div className="lg:w-1/3 w-full h-[50vh] lg:h-screen bg-white flex flex-col border-l border-slate-200">
        {/* Context Analysis (Hidden if no image) */}
        {designState.originalImage && analysis && (
           <div className="p-4 bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
              <span className="font-semibold text-slate-700 uppercase tracking-wider">AI Analysis: </span>
              {analysis}
           </div>
        )}
        
        <div className="flex-1 p-4 h-full overflow-hidden">
           <ChatInterface 
              onRefineDesign={handleRefineDesign} 
              hasImage={!!designState.originalImage} 
           />
        </div>
      </div>
    </div>
  );
};

export default App;
