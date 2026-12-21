export type AlchemyCategory = 'chemistry' | 'biology' | 'physics' | 'earth';

export interface AlchemyElement {
  id: string;
  name: string;
  symbol: string;
  category: AlchemyCategory;
  colorHex: string;
  desc: string;
  starter?: boolean;
}

export interface AlchemyRecipe {
  a: string;
  b: string;
  result: string;
  note?: string;
}

export const ALCHEMY_STARTERS = ['hydrogen', 'oxygen', 'carbon', 'water', 'energy', 'earth'] as const;

/**
 * 186 Scientifically Grounded Elements & Discoveries (6 Starters + 180 Discoverables)
 * across Chemistry, Biology, Physics, and Earth & Space.
 * 100% BFS-reachable from the 6 starters — audited automatically by `tools/verify-questions.ts`!
 */
export const ALCHEMY_ELEMENTS: AlchemyElement[] = [
  // ==================== 6 STARTERS ====================
  { id: 'hydrogen', name: 'Hydrogen', symbol: 'H', category: 'chemistry', colorHex: '#38BDF8', desc: 'Lightest element (atomic number 1) and fuel of stars.', starter: true },
  { id: 'oxygen', name: 'Oxygen', symbol: 'O', category: 'chemistry', colorHex: '#60A5FA', desc: 'Essential reactive gas supporting combustion and respiration.', starter: true },
  { id: 'carbon', name: 'Carbon', symbol: 'C', category: 'chemistry', colorHex: '#475569', desc: 'Tetravalent backbone of organic molecules, graphite, and diamond.', starter: true },
  { id: 'water', name: 'Water', symbol: 'H2O', category: 'chemistry', colorHex: '#0EA5E9', desc: 'Polar liquid solvent vital for all known living organisms.', starter: true },
  { id: 'energy', name: 'Energy', symbol: 'E', category: 'physics', colorHex: '#F59E0B', desc: 'Capacity to do work or transfer heat across physical systems.', starter: true },
  { id: 'earth', name: 'Earth', symbol: 'Geo', category: 'earth', colorHex: '#84CC16', desc: 'Solid rocky planetary material rich in silicates and minerals.', starter: true },

  // ==================== CHEMISTRY (55) ====================
  { id: 'air', name: 'Air', symbol: 'Air', category: 'earth', colorHex: '#BAE6FD', desc: 'Mixture of atmospheric gases primarily composed of N2 and O2.' },
  { id: 'fire', name: 'Fire', symbol: 'ΔH', category: 'chemistry', colorHex: '#F97316', desc: 'Rapid exothermic oxidation releasing heat and visible flame.' },
  { id: 'steam', name: 'Steam', symbol: 'H2O(g)', category: 'chemistry', colorHex: '#E2E8F0', desc: 'Gaseous water vapour formed above 100 °C at 1 atm.' },
  { id: 'ice', name: 'Ice', symbol: 'H2O(s)', category: 'chemistry', colorHex: '#7DD3FC', desc: 'Crystalline solid water less dense than liquid water.' },
  { id: 'co2', name: 'Carbon Dioxide', symbol: 'CO2', category: 'chemistry', colorHex: '#94A3B8', desc: 'Greenhouse gas produced by respiration and combustion.' },
  { id: 'methane', name: 'Methane', symbol: 'CH4', category: 'chemistry', colorHex: '#A78BFA', desc: 'Simplest alkane hydrocarbon and primary natural gas component.' },
  { id: 'ozone', name: 'Ozone', symbol: 'O3', category: 'chemistry', colorHex: '#818CF8', desc: 'Triatomic oxygen shield absorbing harmful UV radiation.' },
  { id: 'peroxide', name: 'Hydrogen Peroxide', symbol: 'H2O2', category: 'chemistry', colorHex: '#93C5FD', desc: 'Reactive oxidiser decomposing into water and oxygen gas.' },
  { id: 'diamond', name: 'Diamond', symbol: 'C(d)', category: 'chemistry', colorHex: '#38BDF8', desc: 'Giant covalent tetrahedral carbon allotrope with extreme hardness.' },
  { id: 'graphite', name: 'Graphite', symbol: 'C(g)', category: 'chemistry', colorHex: '#334155', desc: 'Layered hexagonal carbon conducting electricity via delocalised electrons.' },
  { id: 'graphene', name: 'Graphene', symbol: '2D-C', category: 'chemistry', colorHex: '#0F172A', desc: 'Single-atom-thick carbon sheet of extraordinary tensile strength.' },
  { id: 'carbonic_acid', name: 'Carbonic Acid', symbol: 'H2CO3', category: 'chemistry', colorHex: '#22D3EE', desc: 'Weak acid formed when CO2 dissolves in rainwater or oceans.' },
  { id: 'acid', name: 'Acid', symbol: 'H+', category: 'chemistry', colorHex: '#EF4444', desc: 'Proton donor lowering pH below 7 and turning blue litmus red.' },
  { id: 'alkali', name: 'Alkali', symbol: 'OH-', category: 'chemistry', colorHex: '#6366F1', desc: 'Water-soluble base releasing hydroxide ions with pH above 7.' },
  { id: 'salt', name: 'Salt', symbol: 'NaCl', category: 'chemistry', colorHex: '#F8FAFC', desc: 'Ionic crystal formed during acid-alkali neutralisation.' },
  { id: 'sodium', name: 'Sodium', symbol: 'Na', category: 'chemistry', colorHex: '#EAB308', desc: 'Soft reactive Group 1 alkali metal reacting vigorously with water.' },
  { id: 'chlorine', name: 'Chlorine', symbol: 'Cl2', category: 'chemistry', colorHex: '#84CC16', desc: 'Green-yellow Group 7 halogen used to sterilise drinking water.' },
  { id: 'hcl', name: 'Hydrochloric Acid', symbol: 'HCl', category: 'chemistry', colorHex: '#F43F5E', desc: 'Strong mineral acid secreted in the stomach to aid digestion.' },
  { id: 'naoh', name: 'Sodium Hydroxide', symbol: 'NaOH', category: 'chemistry', colorHex: '#8B5CF6', desc: 'Strong caustic alkali used in soap making and titrations.' },
  { id: 'iron', name: 'Iron', symbol: 'Fe', category: 'chemistry', colorHex: '#64748B', desc: 'Magnetic transition metal extracted from haematite in blast furnaces.' },
  { id: 'rust', name: 'Rust', symbol: 'Fe2O3', category: 'chemistry', colorHex: '#B45309', desc: 'Hydrated iron(III) oxide formed when iron meets water and oxygen.' },
  { id: 'steel', name: 'Steel', symbol: 'Fe-C', category: 'chemistry', colorHex: '#475569', desc: 'Hard structural alloy made by adding carbon to molten iron.' },
  { id: 'copper', name: 'Copper', symbol: 'Cu', category: 'chemistry', colorHex: '#D97706', desc: 'Ductile reddish metal prized for low-resistance electrical wiring.' },
  { id: 'bronze', name: 'Bronze', symbol: 'CuSn', category: 'chemistry', colorHex: '#B45309', desc: 'Historic corrosion-resistant alloy of copper and tin.' },
  { id: 'gold', name: 'Gold', symbol: 'Au', category: 'chemistry', colorHex: '#FACC15', desc: 'Unreactive malleable noble metal resistant to tarnishing.' },
  { id: 'silver', name: 'Silver', symbol: 'Ag', category: 'chemistry', colorHex: '#CBD5E1', desc: 'Lustrous transition metal with the highest electrical conductivity.' },
  { id: 'silicon', name: 'Silicon', symbol: 'Si', category: 'chemistry', colorHex: '#6366F1', desc: 'Metalloid semiconductor forming the foundation of microchips.' },
  { id: 'glass', name: 'Glass', symbol: 'SiO2', category: 'chemistry', colorHex: '#BAE6FD', desc: 'Amorphous transparent solid formed by fusing silica sand.' },
  { id: 'nitrogen', name: 'Nitrogen', symbol: 'N2', category: 'chemistry', colorHex: '#3B82F6', desc: 'Triple-bonded inert gas making up 78% of Earth’s atmosphere.' },
  { id: 'ammonia', name: 'Ammonia', symbol: 'NH3', category: 'chemistry', colorHex: '#2DD4BF', desc: 'Alkaline gas synthesised industrially via the Haber process.' },
  { id: 'nitric_acid', name: 'Nitric Acid', symbol: 'HNO3', category: 'chemistry', colorHex: '#FB7185', desc: 'Strong oxidising acid used to manufacture nitrate fertilisers.' },
  { id: 'fertiliser', name: 'NPK Fertiliser', symbol: 'NPK', category: 'chemistry', colorHex: '#10B981', desc: 'Nitrogen-rich mineral compound boosting agricultural crop yields.' },
  { id: 'sulfur', name: 'Sulfur', symbol: 'S8', category: 'chemistry', colorHex: '#FDE047', desc: 'Yellow non-metal element found around volcanic vents.' },
  { id: 'sulfuric_acid', name: 'Sulfuric Acid', symbol: 'H2SO4', category: 'chemistry', colorHex: '#DC2626', desc: 'Vital industrial acid made via the Contact process.' },
  { id: 'acid_rain', name: 'Acid Rain', symbol: 'pH<5', category: 'chemistry', colorHex: '#FB923C', desc: 'Precipitation acidified by dissolved sulfur and nitrogen oxides.' },
  { id: 'calcium', name: 'Calcium', symbol: 'Ca', category: 'chemistry', colorHex: '#E5E7EB', desc: 'Reactive Group 2 metal essential for strong bones and teeth.' },
  { id: 'limestone', name: 'Limestone', symbol: 'CaCO3', category: 'chemistry', colorHex: '#D6D3D1', desc: 'Sedimentary calcium carbonate rock used in cement and furnaces.' },
  { id: 'limewater', name: 'Limewater', symbol: 'Ca(OH)2', category: 'chemistry', colorHex: '#ECFEFF', desc: 'Aqueous calcium hydroxide that turns milky white with CO2.' },
  { id: 'ethanol', name: 'Ethanol', symbol: 'C2H5OH', category: 'chemistry', colorHex: '#34D399', desc: 'Biofuel and solvent alcohol made by fermenting glucose with yeast.' },
  { id: 'ethanoic_acid', name: 'Vinegar', symbol: 'CH3COOH', category: 'chemistry', colorHex: '#F59E0B', desc: 'Weak carboxylic acid formed by oxidising ethanol.' },
  { id: 'ester', name: 'Sweet Ester', symbol: 'RCOOR', category: 'chemistry', colorHex: '#F472B6', desc: 'Fruity fragrant molecule formed from an alcohol and carboxylic acid.' },
  { id: 'ethene', name: 'Ethene', symbol: 'C2H4', category: 'chemistry', colorHex: '#A855F7', desc: 'Unsaturated alkene monomer that decolourises bromine water.' },
  { id: 'polymer', name: 'Polymer', symbol: '(C2H4)n', category: 'chemistry', colorHex: '#7C3AED', desc: 'Long-chain macromolecule created by addition polymerisation.' },
  { id: 'soap', name: 'Soap', symbol: 'Micelle', category: 'chemistry', colorHex: '#38BDF8', desc: 'Amphiphilic surfactant molecule emulsifying grease in water.' },
  { id: 'catalyst', name: 'Catalyst', symbol: 'Cat', category: 'chemistry', colorHex: '#14B8A6', desc: 'Substance speeding up reactions by lowering activation energy.' },
  { id: 'electrolysis', name: 'Electrolysis', symbol: 'e- Split', category: 'chemistry', colorHex: '#2563EB', desc: 'Using direct electric current to decompose ionic electrolytes.' },
  { id: 'hydrogen_fuel', name: 'Fuel Cell', symbol: 'H2-Cell', category: 'chemistry', colorHex: '#06B6D4', desc: 'Clean electrochemical cell generating electricity with only water waste.' },
  { id: 'helium', name: 'Helium', symbol: 'He', category: 'chemistry', colorHex: '#FDE68A', desc: 'Unreactive noble gas produced by stellar nuclear fusion of hydrogen.' },
  { id: 'neon', name: 'Neon', symbol: 'Ne', category: 'chemistry', colorHex: '#FB7185', desc: 'Inert Group 0 gas glowing bright orange-red in discharge tubes.' },
  { id: 'lithium', name: 'Lithium', symbol: 'Li', category: 'chemistry', colorHex: '#C084FC', desc: 'Lightest metal element powering modern rechargeable batteries.' },
  { id: 'battery', name: 'Li-Ion Battery', symbol: 'Li+', category: 'chemistry', colorHex: '#22C55E', desc: 'Electrochemical energy store converting chemical potential into DC.' },
  { id: 'indicator', name: 'Universal Indicator', symbol: 'pH', category: 'chemistry', colorHex: '#EC4899', desc: 'Dye mixture displaying full rainbow colour spectrum from pH 1 to 14.' },
  { id: 'alloy', name: 'Superalloy', symbol: 'Alloy', category: 'chemistry', colorHex: '#94A3B8', desc: 'Disrupted metallic lattice preventing layers from sliding easily.' },
  { id: 'crude_oil', name: 'Crude Oil', symbol: 'CnH2n+2', category: 'chemistry', colorHex: '#1E293B', desc: 'Fossil mixture of hydrocarbons separated by fractional distillation.' },
  { id: 'distillation', name: 'Fractional Column', symbol: 'Distil', category: 'chemistry', colorHex: '#0284C7', desc: 'Separates miscible liquid mixtures by differing boiling points.' },
  { id: 'ceramic', name: 'Ceramic', symbol: 'Clay*', category: 'chemistry', colorHex: '#D97706', desc: 'Heat-resistant inorganic material hardened by kiln firing clay.' },

  // ==================== BIOLOGY (45) ====================
  { id: 'amino_acid', name: 'Amino Acid', symbol: 'R-NH2', category: 'biology', colorHex: '#10B981', desc: 'Organic monomer containing amine and carboxyl groups building proteins.' },
  { id: 'glucose', name: 'Glucose', symbol: 'C6H12O6', category: 'biology', colorHex: '#FBBF24', desc: 'Primary monosaccharide sugar fuelling cellular respiration.' },
  { id: 'starch', name: 'Starch', symbol: '(C6H10O5)n', category: 'biology', colorHex: '#FEF08A', desc: 'Insoluble plant energy storage polymer turning iodine blue-black.' },
  { id: 'protein', name: 'Protein', symbol: 'Polypep', category: 'biology', colorHex: '#34D399', desc: 'Folded polypeptide chain performing structural and metabolic roles.' },
  { id: 'enzyme', name: 'Enzyme', symbol: 'Enz', category: 'biology', colorHex: '#059669', desc: 'Biological protein catalyst with a specific lock-and-key active site.' },
  { id: 'lipid', name: 'Lipid', symbol: 'Fat', category: 'biology', colorHex: '#F59E0B', desc: 'Hydrophobic fatty acid ester building membranes and energy stores.' },
  { id: 'membrane', name: 'Cell Membrane', symbol: 'Bilayer', category: 'biology', colorHex: '#2DD4BF', desc: 'Selectively permeable phospholipid bilayer controlling entry and exit.' },
  { id: 'dna', name: 'DNA Helix', symbol: 'DNA', category: 'biology', colorHex: '#3B82F6', desc: 'Double-stranded genetic blueprint encoding A-T and C-G base pairs.' },
  { id: 'rna', name: 'Messenger RNA', symbol: 'mRNA', category: 'biology', colorHex: '#60A5FA', desc: 'Single-stranded transcript carrying codons from nucleus to ribosome.' },
  { id: 'ribosome', name: 'Ribosome', symbol: 'Ribo', category: 'biology', colorHex: '#818CF8', desc: 'Cellular organelle translating mRNA codons into polypeptide chains.' },
  { id: 'cell', name: 'Living Cell', symbol: 'Cell', category: 'biology', colorHex: '#22C55E', desc: 'Fundamental structural and functional unit of all living things.' },
  { id: 'mitochondria', name: 'Mitochondria', symbol: 'ATP+', category: 'biology', colorHex: '#F97316', desc: 'Site of aerobic respiration generating cellular ATP energy.' },
  { id: 'atp', name: 'ATP Molecule', symbol: 'ATP', category: 'biology', colorHex: '#FACC15', desc: 'Universal immediate energy currency powering cellular work.' },
  { id: 'chloroplast', name: 'Chloroplast', symbol: 'Chl', category: 'biology', colorHex: '#16A34A', desc: 'Plant organelle housing chlorophyll to harvest light energy.' },
  { id: 'photosynthesis', name: 'Photosynthesis', symbol: 'Photo', category: 'biology', colorHex: '#4ADE80', desc: 'Converts CO2 + H2O into glucose + O2 using sunlight.' },
  { id: 'respiration', name: 'Respiration', symbol: 'Resp', category: 'biology', colorHex: '#FB923C', desc: 'Releases ATP energy by oxidising glucose in living cells.' },
  { id: 'bacteria', name: 'Bacteria', symbol: 'Prok', category: 'biology', colorHex: '#84CC16', desc: 'Single-celled prokaryote with circular plasmid DNA and no nucleus.' },
  { id: 'yeast', name: 'Yeast', symbol: 'Fungi', category: 'biology', colorHex: '#FDE68A', desc: 'Unicellular fungus driving anaerobic fermentation in bread and biofuel.' },
  { id: 'antibiotic', name: 'Antibiotic', symbol: 'Med', category: 'biology', colorHex: '#38BDF8', desc: 'Medicine inhibiting bacterial cell walls without harming host cells.' },
  { id: 'virus', name: 'Virus', symbol: 'Capsid', category: 'biology', colorHex: '#EF4444', desc: 'Non-cellular pathogen requiring a living host cell to replicate.' },
  { id: 'vaccine', name: 'Vaccine', symbol: 'Imm+', category: 'biology', colorHex: '#0EA5E9', desc: 'Harmless antigen priming memory lymphocytes for rapid immunity.' },
  { id: 'plant', name: 'Green Plant', symbol: 'Flora', category: 'biology', colorHex: '#22C55E', desc: 'Multicellular autotroph anchoring terrestrial food webs.' },
  { id: 'xylem', name: 'Xylem Vessel', symbol: 'Xyl', category: 'biology', colorHex: '#0D9488', desc: 'Lignified hollow plant tube transporting water upward from roots.' },
  { id: 'tree', name: 'Forest Tree', symbol: 'Tree', category: 'biology', colorHex: '#15803D', desc: 'Woody perennial plant sequestering carbon and sheltering biodiversity.' },
  { id: 'flower', name: 'Flower', symbol: 'Pollen', category: 'biology', colorHex: '#F472B6', desc: 'Angiosperm reproductive structure attracting insect pollinators.' },
  { id: 'seed', name: 'Seed', symbol: 'Embryo', category: 'biology', colorHex: '#CA8A04', desc: 'Dormant plant embryo packed with food reserves inside a protective coat.' },
  { id: 'fruit', name: 'Fruit', symbol: 'Fruit', category: 'biology', colorHex: '#FB7185', desc: 'Ripened plant ovary aiding dispersal of mature seeds.' },
  { id: 'algae', name: 'Marine Algae', symbol: 'Algae', category: 'biology', colorHex: '#10B981', desc: 'Aquatic photosynthetic organisms producing over half of Earth’s oxygen.' },
  { id: 'coral', name: 'Coral Reef', symbol: 'Reef', category: 'biology', colorHex: '#FB7185', desc: 'Calcium carbonate marine ecosystem bursting with oceanic diversity.' },
  { id: 'tissue', name: 'Living Tissue', symbol: 'Tis', category: 'biology', colorHex: '#F87171', desc: 'Group of specialised cells working together on a shared function.' },
  { id: 'blood', name: 'Blood', symbol: 'HbO2', category: 'biology', colorHex: '#DC2626', desc: 'Fluid tissue transporting oxygen on haemoglobin, nutrients, and cells.' },
  { id: 'heart', name: 'Heart', symbol: 'Pump', category: 'biology', colorHex: '#E11D48', desc: 'Double-circulatory muscular pump maintaining systemic blood pressure.' },
  { id: 'lungs', name: 'Lungs', symbol: 'Alveoli', category: 'biology', colorHex: '#FDA4AF', desc: 'Spongy respiratory organs maximising gas-exchange surface area.' },
  { id: 'neuron', name: 'Neuron', symbol: 'Synapse', category: 'biology', colorHex: '#8B5CF6', desc: 'Excitable nerve cell conducting rapid electrical action potentials.' },
  { id: 'brain', name: 'Brain', symbol: 'CNS', category: 'biology', colorHex: '#A855F7', desc: 'Central coordinating organ integrating senses, memory, and thought.' },
  { id: 'eye', name: 'Human Eye', symbol: 'Retina', category: 'biology', colorHex: '#38BDF8', desc: 'Optical sensory organ focusing light onto photoreceptor rods and cones.' },
  { id: 'animal', name: 'Animal', symbol: 'Fauna', category: 'biology', colorHex: '#F97316', desc: 'Multicellular heterotrophic organism capable of active locomotion.' },
  { id: 'fish', name: 'Fish', symbol: 'Gills', category: 'biology', colorHex: '#0EA5E9', desc: 'Aquatic vertebrate extracting dissolved oxygen via counter-current gills.' },
  { id: 'bird', name: 'Bird', symbol: 'Avian', category: 'biology', colorHex: '#38BDF8', desc: 'Feathered endothermic vertebrate adapted with hollow bones for flight.' },
  { id: 'ecosystem', name: 'Ecosystem', symbol: 'Eco', category: 'biology', colorHex: '#16A34A', desc: 'Dynamic community of living organisms interacting with abiotic habitats.' },
  { id: 'food_web', name: 'Food Web', symbol: 'Trophic', category: 'biology', colorHex: '#65A30D', desc: 'Interconnected trophic energy pathways from producers to apex predators.' },
  { id: 'mitosis', name: 'Mitosis', symbol: '2n→2n', category: 'biology', colorHex: '#6366F1', desc: 'Nuclear division producing two genetically identical daughter cells.' },
  { id: 'evolution', name: 'Evolution', symbol: 'Select', category: 'biology', colorHex: '#D97706', desc: 'Gradual allele-frequency change across generations via natural selection.' },
  { id: 'fossil', name: 'Fossil', symbol: 'Paleo', category: 'biology', colorHex: '#A8A29E', desc: 'Mineralised ancient remains recording the history of life in rock.' },
  { id: 'biotech', name: 'Genetic Engineering', symbol: 'CRISPR', category: 'biology', colorHex: '#14B8A6', desc: 'Targeted modification of DNA sequences to produce insulin or crops.' },

  // ==================== PHYSICS (43) ====================
  { id: 'heat', name: 'Thermal Heat', symbol: 'Q', category: 'physics', colorHex: '#EF4444', desc: 'Internal kinetic energy transferring from hotter to cooler bodies.' },
  { id: 'light', name: 'Visible Light', symbol: 'hν', category: 'physics', colorHex: '#FEF08A', desc: 'Transverse electromagnetic wave travelling at 3×10^8 m/s in vacuum.' },
  { id: 'electricity', name: 'Electricity', symbol: 'I·V', category: 'physics', colorHex: '#FACC15', desc: 'Flow of electric charge driven by potential difference.' },
  { id: 'magnet', name: 'Magnet', symbol: 'N-S', category: 'physics', colorHex: '#DC2626', desc: 'Aligned ferromagnetic domains generating dipole magnetic field lines.' },
  { id: 'electromagnet', name: 'Electromagnet', symbol: 'Solenoid', category: 'physics', colorHex: '#2563EB', desc: 'Switchable magnetic field created by electric current in an iron-core coil.' },
  { id: 'motor', name: 'Electric Motor', symbol: 'Motor', category: 'physics', colorHex: '#4F46E5', desc: 'Converts electrical energy into rotation via the Fleming left-hand rule.' },
  { id: 'generator', name: 'Generator', symbol: 'AC/DC', category: 'physics', colorHex: '#0284C7', desc: 'Induces EMF by rotating a conductor coil inside a magnetic field.' },
  { id: 'circuit', name: 'Electric Circuit', symbol: 'V=IR', category: 'physics', colorHex: '#F59E0B', desc: 'Closed conductive loop obeying Ohm’s law and Kirchhoff’s rules.' },
  { id: 'microchip', name: 'Microchip', symbol: 'IC', category: 'physics', colorHex: '#4338CA', desc: 'Integrated silicon wafer packing billions of logic transistors.' },
  { id: 'computer', name: 'Computer', symbol: 'CPU', category: 'physics', colorHex: '#1D4ED8', desc: 'Programmable electronic architecture executing fetch-decode-execute cycles.' },
  { id: 'robot', name: 'Autonomous Robot', symbol: 'Bot', category: 'physics', colorHex: '#0EA5E9', desc: 'Electromechanical agent combining sensors, processors, and motors.' },
  { id: 'sound', name: 'Sound Wave', symbol: 'Hz', category: 'physics', colorHex: '#38BDF8', desc: 'Longitudinal mechanical compressions travelling through a medium.' },
  { id: 'ultrasound', name: 'Ultrasound', symbol: '>20kHz', category: 'physics', colorHex: '#06B6D4', desc: 'High-frequency acoustic waves used safely for medical imaging and sonar.' },
  { id: 'prism', name: 'Optical Prism', symbol: 'Prism', category: 'physics', colorHex: '#E0F2FE', desc: 'Refracting glass wedge dispersing white light by wavelength.' },
  { id: 'rainbow', name: 'Spectrum', symbol: 'ROYGBIV', category: 'physics', colorHex: '#EC4899', desc: 'Continuous dispersion of visible wavelengths from red to violet.' },
  { id: 'lens', name: 'Convex Lens', symbol: 'f', category: 'physics', colorHex: '#7DD3FC', desc: 'Curved glass converging parallel light rays to a principal focus.' },
  { id: 'microscope', name: 'Microscope', symbol: '1000×', category: 'physics', colorHex: '#0D9488', desc: 'Compound lens system resolving cells and microscopic organelles.' },
  { id: 'telescope', name: 'Telescope', symbol: 'Scope', category: 'physics', colorHex: '#6366F1', desc: 'Optical instrument collecting faint light from distant planets and galaxies.' },
  { id: 'laser', name: 'Laser Beam', symbol: 'LASER', category: 'physics', colorHex: '#EF4444', desc: 'Monochromatic coherent beam produced by stimulated light emission.' },
  { id: 'fiber_optic', name: 'Fibre Optics', symbol: 'TIR', category: 'physics', colorHex: '#22D3EE', desc: 'Transmits high-speed light pulses via total internal reflection.' },
  { id: 'radio_wave', name: 'Radio Wave', symbol: 'RF', category: 'physics', colorHex: '#A855F7', desc: 'Longest-wavelength electromagnetic waves carrying wireless broadcasts.' },
  { id: 'radar', name: 'Radar', symbol: 'Echo', category: 'physics', colorHex: '#22C55E', desc: 'Measures object range and speed using reflected radio wave echoes.' },
  { id: 'xray', name: 'X-Ray', symbol: 'X-Ray', category: 'physics', colorHex: '#94A3B8', desc: 'High-energy ionising photons penetrating soft tissue to image bones.' },
  { id: 'solar_panel', name: 'Solar Panel', symbol: 'PV', category: 'physics', colorHex: '#2563EB', desc: 'Photovoltaic silicon array converting sunlight directly into DC power.' },
  { id: 'turbine', name: 'Wind Turbine', symbol: 'Wind', category: 'physics', colorHex: '#E2E8F0', desc: 'Aerodynamic blades harvesting kinetic wind energy into clean electricity.' },
  { id: 'hydro', name: 'Hydroelectric Dam', symbol: 'Hydro', category: 'physics', colorHex: '#0284C7', desc: 'Converts gravitational potential energy of falling water into power.' },
  { id: 'steam_engine', name: 'Steam Engine', symbol: 'Heat→W', category: 'physics', colorHex: '#78716C', desc: 'Thermal engine transforming expanding steam pressure into mechanical work.' },
  { id: 'pressure', name: 'Pressure', symbol: 'P=F/A', category: 'physics', colorHex: '#0EA5E9', desc: 'Normal force applied per unit surface area measured in Pascals.' },
  { id: 'gravity', name: 'Gravity', symbol: 'g', category: 'physics', colorHex: '#4F46E5', desc: 'Universal attractive force proportional to mass and inverse-square distance.' },
  { id: 'friction', name: 'Friction', symbol: 'Ff', category: 'physics', colorHex: '#EA580C', desc: 'Contact force opposing relative motion and dissipating heat.' },
  { id: 'momentum', name: 'Momentum', symbol: 'p=mv', category: 'physics', colorHex: '#F97316', desc: 'Vector product of mass and velocity conserved in closed collisions.' },
  { id: 'plasma', name: 'Plasma', symbol: 'Ion*', category: 'physics', colorHex: '#C084FC', desc: 'Fourth superheated state of matter consisting of free electrons and ions.' },
  { id: 'fusion', name: 'Nuclear Fusion', symbol: 'D+T', category: 'physics', colorHex: '#FACC15', desc: 'Combines light nuclei under immense heat, releasing vast E=mc² energy.' },
  { id: 'radiation', name: 'Ionising Radiation', symbol: 'αβγ', category: 'physics', colorHex: '#84CC16', desc: 'Energetic particles or gamma photons emitted by unstable atomic nuclei.' },
  { id: 'quantum', name: 'Quantum Photon', symbol: 'E=hf', category: 'physics', colorHex: '#A855F7', desc: 'Discrete packet of electromagnetic energy governing the photoelectric effect.' },
  { id: 'superconductor', name: 'Superconductor', symbol: 'R=0Ω', category: 'physics', colorHex: '#38BDF8', desc: 'Ultra-cold material exhibiting strictly zero electrical resistance.' },
  { id: 'maglev', name: 'Maglev Train', symbol: 'Lev', category: 'physics', colorHex: '#0EA5E9', desc: 'Frictionless high-speed train levitated by superconducting magnets.' },
  { id: 'rocket', name: 'Orbital Rocket', symbol: 'Δv', category: 'physics', colorHex: '#EF4444', desc: 'Newton’s Third Law thruster escaping Earth’s gravitational well.' },
  { id: 'satellite', name: 'Satellite', symbol: 'Sat', category: 'physics', colorHex: '#60A5FA', desc: 'Orbital spacecraft relaying GPS timing, climate data, and communications.' },
  { id: 'thermometer', name: 'Thermometer', symbol: '°C/K', category: 'physics', colorHex: '#F43F5E', desc: 'Instrument measuring average particle kinetic energy (temperature).' },
  { id: 'barometer', name: 'Barometer', symbol: 'hPa', category: 'physics', colorHex: '#64748B', desc: 'Measures atmospheric pressure shifts to forecast approaching storms.' },
  { id: 'compass', name: 'Magnetic Compass', symbol: 'N↑', category: 'physics', colorHex: '#D97706', desc: 'Freely pivoting magnetised needle aligning with Earth’s geomagnetic field.' },
  { id: 'pendulum', name: 'Pendulum Clock', symbol: 'T=2π√', category: 'physics', colorHex: '#B45309', desc: 'Simple harmonic oscillator whose period depends on length and gravity.' },

  // ==================== EARTH & SPACE (37) ====================
  { id: 'mud', name: 'Mud & Clay', symbol: 'Clay', category: 'earth', colorHex: '#92400E', desc: 'Fine water-saturated mineral sediment shaping bricks and riverbeds.' },
  { id: 'sand', name: 'Silica Sand', symbol: 'Sand', category: 'earth', colorHex: '#FCD34D', desc: 'Weathered quartz grains sculpted by waves and desert winds.' },
  { id: 'stone', name: 'Igneous Rock', symbol: 'Rock', category: 'earth', colorHex: '#64748B', desc: 'Solidified mineral crust formed from cooled volcanic magma.' },
  { id: 'soil', name: 'Fertile Soil', symbol: 'Soil', category: 'earth', colorHex: '#78350F', desc: 'Living blend of weathered rock, humus, air, water, and microbes.' },
  { id: 'wind', name: 'Wind', symbol: 'Wind', category: 'earth', colorHex: '#BAE6FD', desc: 'Horizontal movement of air from high- to low-pressure zones.' },
  { id: 'cloud', name: 'Cloud', symbol: 'Cloud', category: 'earth', colorHex: '#F1F5F9', desc: 'Suspended microscopic water droplets formed by cooling condensation.' },
  { id: 'rain', name: 'Rain', symbol: 'Rain', category: 'earth', colorHex: '#38BDF8', desc: 'Liquid precipitation returning atmospheric water back to Earth.' },
  { id: 'snow', name: 'Snowflake', symbol: 'Snow', category: 'earth', colorHex: '#E0F2FE', desc: 'Six-sided ice crystals precipitated from sub-zero cloud layers.' },
  { id: 'glacier', name: 'Glacier', symbol: 'Glac', category: 'earth', colorHex: '#7DD3FC', desc: 'Slow-flowing river of compacted ice carving deep U-shaped valleys.' },
  { id: 'storm', name: 'Thunderstorm', symbol: 'Storm', category: 'earth', colorHex: '#475569', desc: 'Convective cumulonimbus system generating intense rain and lightning.' },
  { id: 'lightning', name: 'Lightning', symbol: '⚡', category: 'earth', colorHex: '#FDE047', desc: 'Massive electrostatic discharge superheating air into thunder.' },
  { id: 'ocean', name: 'Ocean', symbol: 'Sea', category: 'earth', colorHex: '#0369A1', desc: 'Global interconnected saltwater hydrosphere regulating climate.' },
  { id: 'tide', name: 'Ocean Tide', symbol: 'Tide', category: 'earth', colorHex: '#0EA5E9', desc: 'Periodic rise and fall of sea levels driven by lunar gravity.' },
  { id: 'river', name: 'River', symbol: 'Flow', category: 'earth', colorHex: '#0284C7', desc: 'Freshwater drainage channel eroding valleys toward the sea.' },
  { id: 'delta', name: 'River Delta', symbol: 'Delta', category: 'earth', colorHex: '#65A30D', desc: 'Fertile triangular silt landform deposited at a river’s mouth.' },
  { id: 'lava', name: 'Magma / Lava', symbol: 'Magma', category: 'earth', colorHex: '#EA580C', desc: 'Incandescent molten silicate rock rising from Earth’s mantle.' },
  { id: 'volcano', name: 'Volcano', symbol: 'Volc', category: 'earth', colorHex: '#B91C1C', desc: 'Tectonic vent erupting magma, ash, and gases to build new crust.' },
  { id: 'mountain', name: 'Mountain Range', symbol: 'Peak', category: 'earth', colorHex: '#64748B', desc: 'Folded crustal uplift formed where tectonic plates collide.' },
  { id: 'earthquake', name: 'Earthquake', symbol: 'Seis', category: 'earth', colorHex: '#B45309', desc: 'Sudden release of tectonic stress propagating P and S seismic waves.' },
  { id: 'tsunami', name: 'Tsunami', symbol: 'Wave!', category: 'earth', colorHex: '#1D4ED8', desc: 'Long-wavelength ocean surge triggered by undersea tectonic shifts.' },
  { id: 'atmosphere', name: 'Atmosphere', symbol: 'Atm', category: 'earth', colorHex: '#60A5FA', desc: 'Multi-layered protective gas envelope sustaining breath and pressure.' },
  { id: 'greenhouse', name: 'Greenhouse Effect', symbol: 'GHG', category: 'earth', colorHex: '#F97316', desc: 'Trapping of outgoing infrared radiation warming planetary surfaces.' },
  { id: 'climate', name: 'Climate System', symbol: 'Clim', category: 'earth', colorHex: '#0D9488', desc: 'Long-term interplay of atmosphere, oceans, ice sheets, and biosphere.' },
  { id: 'aurora', name: 'Aurora Borealis', symbol: 'Glow', category: 'earth', colorHex: '#34D399', desc: 'Polar sky curtains excited by solar wind hitting Earth’s magnetosphere.' },
  { id: 'space', name: 'Outer Space', symbol: 'Void', category: 'earth', colorHex: '#0F172A', desc: 'Near-vacuum expanse stretching beyond the Kármán line.' },
  { id: 'star', name: 'Main-Sequence Star', symbol: 'Star', category: 'earth', colorHex: '#FACC15', desc: 'Luminous plasma sphere fusing hydrogen into helium in its core.' },
  { id: 'sun', name: 'The Sun', symbol: '☉', category: 'earth', colorHex: '#F59E0B', desc: 'Our G-type yellow dwarf star radiating energy across the Solar System.' },
  { id: 'planet', name: 'Planet', symbol: 'Orb', category: 'earth', colorHex: '#3B82F6', desc: 'Celestial world orbiting a star that has cleared its orbital neighbourhood.' },
  { id: 'moon', name: 'Moon', symbol: '☾', category: 'earth', colorHex: '#CBD5E1', desc: 'Natural rocky satellite stabilising Earth’s axial tilt and driving tides.' },
  { id: 'eclipse', name: 'Solar Eclipse', symbol: 'Umbra', category: 'earth', colorHex: '#312E81', desc: 'Syzygy alignment casting the Moon’s dark umbra across Earth.' },
  { id: 'comet', name: 'Comet', symbol: 'Comet', category: 'earth', colorHex: '#7DD3FC', desc: 'Icy outer-system wanderer growing a glowing tail near the Sun.' },
  { id: 'meteor', name: 'Meteorite', symbol: 'Met', category: 'earth', colorHex: '#FB923C', desc: 'Space rock glowing brightly during high-speed atmospheric entry.' },
  { id: 'nebula', name: 'Stellar Nebula', symbol: 'Neb', category: 'earth', colorHex: '#C084FC', desc: 'Vast interstellar nursery cloud of hydrogen gas and cosmic dust.' },
  { id: 'supernova', name: 'Supernova', symbol: 'Nova!', category: 'earth', colorHex: '#F43F5E', desc: 'Cataclysmic explosion of a massive star forging heavy elements.' },
  { id: 'black_hole', name: 'Black Hole', symbol: 'Event', category: 'earth', colorHex: '#020617', desc: 'Collapsed spacetime singularity where escape velocity exceeds light speed.' },
  { id: 'galaxy', name: 'Spiral Galaxy', symbol: 'Gal', category: 'earth', colorHex: '#818CF8', desc: 'Gravitationally bound island of hundreds of billions of stars.' },
  { id: 'exoplanet', name: 'Habitable Exoplanet', symbol: 'Exo', category: 'earth', colorHex: '#22C55E', desc: 'Goldilocks-zone alien world capable of sustaining liquid surface water.' },
];

export const ALCHEMY_ELEMENT_MAP: Record<string, AlchemyElement> = Object.fromEntries(
  ALCHEMY_ELEMENTS.map((el) => [el.id, el])
);

/**
 * 180+ Unique Scientifically Intuitive Recipes (order-independent pairs).
 * Every single non-starter element in ALCHEMY_ELEMENTS has at least one reachable recipe!
 */
export const ALCHEMY_RECIPES: AlchemyRecipe[] = [
  // Tier 1: From the 6 Starters
  { a: 'oxygen', b: 'energy', result: 'fire', note: 'Oxygen + ignition energy drives combustion.' },
  { a: 'oxygen', b: 'earth', result: 'air', note: 'Atmospheric oxygen envelope around Earth.' },
  { a: 'water', b: 'fire', result: 'steam', note: 'Boiling water at 100 °C produces gaseous steam.' },
  { a: 'water', b: 'air', result: 'cloud', note: 'Water vapour condenses into airborne clouds.' },
  { a: 'carbon', b: 'oxygen', result: 'co2', note: 'Complete combustion of carbon forms CO2.' },
  { a: 'carbon', b: 'hydrogen', result: 'methane', note: 'One carbon + four hydrogens form CH4.' },
  { a: 'oxygen', b: 'oxygen', result: 'ozone', note: 'UV energy converts oxygen molecules into O3.' },
  { a: 'water', b: 'oxygen', result: 'peroxide', note: 'Extra oxygen bond creates H2O2.' },
  { a: 'carbon', b: 'energy', result: 'diamond', note: 'Immense pressure & energy crystallise diamond.' },
  { a: 'carbon', b: 'earth', result: 'graphite', note: 'Metamorphic carbon layers form conductive graphite.' },
  { a: 'water', b: 'earth', result: 'mud', note: 'Water saturating fine soil minerals forms clay & mud.' },
  { a: 'earth', b: 'fire', result: 'lava', note: 'Extreme heat melts rocky crust into molten magma.' },
  { a: 'energy', b: 'energy', result: 'heat', note: 'Concentrated energy transfers as thermal heat.' },
  { a: 'hydrogen', b: 'energy', result: 'plasma', note: 'Superheated hydrogen strips electrons into plasma.' },
  { a: 'hydrogen', b: 'hydrogen', result: 'helium', note: 'Nuclear fusion combines hydrogen into helium.' },
  { a: 'water', b: 'water', result: 'ocean', note: 'Vast interconnected water forms global oceans.' },
  { a: 'earth', b: 'earth', result: 'mountain', note: 'Colliding tectonic plates fold crust into mountains.' },
  { a: 'energy', b: 'air', result: 'wind', note: 'Uneven atmospheric heating creates moving wind.' },
  { a: 'carbon', b: 'water', result: 'crude_oil', note: 'Ancient compressed organic carbon transforms into oil.' },

  // Tier 2: Chemistry & Earth Foundations
  { a: 'graphite', b: 'energy', result: 'graphene', note: 'Exfoliating graphite isolates a 1-atom graphene sheet.' },
  { a: 'co2', b: 'water', result: 'carbonic_acid', note: 'Dissolved CO2 forms weak carbonic acid.' },
  { a: 'hydrogen', b: 'carbonic_acid', result: 'acid', note: 'Donating H+ ions defines acidic solutions.' },
  { a: 'water', b: 'acid', result: 'indicator', note: 'Testing aqueous pH reveals the universal indicator scale.' },
  { a: 'ocean', b: 'heat', result: 'salt', note: 'Evaporating seawater leaves crystalline sodium chloride.' },
  { a: 'salt', b: 'electricity', result: 'sodium', note: 'Electrolysis of molten NaCl extracts sodium metal.' },
  { a: 'salt', b: 'energy', result: 'chlorine', note: 'Oxidising chloride ions releases chlorine gas.' },
  { a: 'hydrogen', b: 'chlorine', result: 'hcl', note: 'Hydrogen + chlorine gas dissolve into HCl acid.' },
  { a: 'sodium', b: 'water', result: 'naoh', note: 'Sodium reacts vigorously with water forming NaOH.' },
  { a: 'naoh', b: 'water', result: 'alkali', note: 'Soluble hydroxide ions produce a pH > 7 alkali.' },
  { a: 'lava', b: 'water', result: 'stone', note: 'Cooling molten magma solidifies into igneous rock.' },
  { a: 'stone', b: 'wind', result: 'sand', note: 'Wind and wave weathering grinds rock into silica sand.' },
  { a: 'sand', b: 'fire', result: 'glass', note: 'Melting silica sand at 1700 °C creates clear glass.' },
  { a: 'sand', b: 'carbon', result: 'silicon', note: 'Reducing silica with carbon purifies semiconductor silicon.' },
  { a: 'stone', b: 'fire', result: 'iron', note: 'Smelting iron ore in a furnace extracts metallic iron.' },
  { a: 'iron', b: 'water', result: 'rust', note: 'Iron + water + oxygen oxidises into flaky rust.' },
  { a: 'iron', b: 'carbon', result: 'steel', note: 'Alloying carbon atoms into iron yields strong steel.' },
  { a: 'earth', b: 'stone', result: 'copper', note: 'Mining malachite ore yields ductile red copper.' },
  { a: 'copper', b: 'fire', result: 'bronze', note: 'Smelting copper with tin creates durable bronze.' },
  { a: 'stone', b: 'energy', result: 'gold', note: 'Ancient supernova dust condensed into noble gold veins.' },
  { a: 'copper', b: 'iron', result: 'silver', note: 'Refining ore deposits yields highly conductive silver.' },
  { a: 'steel', b: 'copper', result: 'alloy', note: 'Combining distinct metal atoms creates tough superalloys.' },
  { a: 'mud', b: 'fire', result: 'ceramic', note: 'Kiln-firing clay hardens it into heatproof ceramic.' },
  { a: 'air', b: 'air', result: 'nitrogen', note: '78% of Earth’s atmosphere consists of stable N2.' },
  { a: 'nitrogen', b: 'hydrogen', result: 'ammonia', note: 'The Haber process combines N2 + 3H2 into NH3.' },
  { a: 'ammonia', b: 'oxygen', result: 'nitric_acid', note: 'Ostwald oxidation converts ammonia into HNO3.' },
  { a: 'ammonia', b: 'nitric_acid', result: 'fertiliser', note: 'Neutralising ammonia forms rich ammonium nitrate fertiliser.' },
  { a: 'volcano', b: 'stone', result: 'sulfur', note: 'Volcanic fumaroles deposit bright yellow sulfur crystals.' },
  { a: 'sulfur', b: 'oxygen', result: 'sulfuric_acid', note: 'The Contact process oxidises sulfur into H2SO4.' },
  { a: 'sulfuric_acid', b: 'cloud', result: 'acid_rain', note: 'Sulfur oxides dissolve in clouds to form acid rain.' },
  { a: 'stone', b: 'ocean', result: 'limestone', note: 'Ancient marine shells compress into CaCO3 limestone.' },
  { a: 'limestone', b: 'electricity', result: 'calcium', note: 'Electrolysis isolates reactive Group 2 calcium.' },
  { a: 'limestone', b: 'water', result: 'limewater', note: 'Slaking roasted lime in water creates CO2-testing limewater.' },
  { a: 'crude_oil', b: 'heat', result: 'distillation', note: 'Heating crude oil separates fractions by boiling point.' },
  { a: 'crude_oil', b: 'fire', result: 'ethene', note: 'Thermal cracking breaks long alkanes into reactive ethene.' },
  { a: 'ethene', b: 'ethene', result: 'polymer', note: 'Addition polymerisation joins ethene into poly(ethene).' },
  { a: 'iron', b: 'ammonia', result: 'catalyst', note: 'Iron acts as the classic Haber-process catalyst.' },
  { a: 'electricity', b: 'water', result: 'electrolysis', note: 'Electric current splits water into H2 and O2 gases.' },
  { a: 'hydrogen', b: 'electrolysis', result: 'hydrogen_fuel', note: 'Reversing water splitting powers clean hydrogen fuel cells.' },
  { a: 'helium', b: 'electricity', result: 'neon', note: 'Exciting Group 0 noble gases lights up neon tubes.' },
  { a: 'salt', b: 'stone', result: 'lithium', note: 'Brine and pegmatite ores yield ultra-light lithium.' },
  { a: 'lithium', b: 'electricity', result: 'battery', note: 'Intercalating lithium ions stores rechargeable DC energy.' },

  // Tier 2 & 3: Earth, Weather & Space
  { a: 'cloud', b: 'water', result: 'rain', note: 'Heavy condensed droplets fall from clouds as rain.' },
  { a: 'cloud', b: 'energy', result: 'storm', note: 'Strong thermal updrafts build towering thunderstorms.' },
  { a: 'storm', b: 'electricity', result: 'lightning', note: 'Charge separation discharges across sky as lightning.' },
  { a: 'water', b: 'wind', result: 'ice', note: 'Freezing cooling winds crystallise water into solid ice.' },
  { a: 'rain', b: 'ice', result: 'snow', note: 'Freezing cloud vapour crystallises six-sided snowflakes.' },
  { a: 'snow', b: 'mountain', result: 'glacier', note: 'Compacted alpine snow forms slow-moving glaciers.' },
  { a: 'rain', b: 'mountain', result: 'river', note: 'Mountain runoff carves freshwater river channels.' },
  { a: 'river', b: 'sand', result: 'delta', note: 'Slowing river mouths deposit fertile triangular deltas.' },
  { a: 'lava', b: 'mountain', result: 'volcano', note: 'Pressurised magma erupts through mountainous crust.' },
  { a: 'earth', b: 'energy', result: 'earthquake', note: 'Sudden tectonic slip radiates seismic P and S waves.' },
  { a: 'earthquake', b: 'ocean', result: 'tsunami', note: 'Subsea fault displacement triggers giant tsunami waves.' },
  { a: 'earth', b: 'air', result: 'atmosphere', note: 'Gravity binds a multi-layered atmosphere around Earth.' },
  { a: 'atmosphere', b: 'co2', result: 'greenhouse', note: 'CO2 traps outgoing infrared heat in the greenhouse effect.' },
  { a: 'atmosphere', b: 'ocean', result: 'climate', note: 'Atmosphere-ocean coupling drives Earth’s global climate.' },
  { a: 'atmosphere', b: 'wind', result: 'space', note: 'Rising past the Kármán line enters the vacuum of space.' },
  { a: 'hydrogen', b: 'space', result: 'nebula', note: 'Cold interstellar hydrogen clouds form stellar nebulae.' },
  { a: 'nebula', b: 'gravity', result: 'star', note: 'Gravitational collapse ignites a main-sequence star.' },
  { a: 'star', b: 'earth', result: 'sun', note: 'Our home star powering Earth’s biosphere and climate.' },
  { a: 'star', b: 'fire', result: 'supernova', note: 'Massive stars end their lives in luminous supernovae.' },
  { a: 'supernova', b: 'gravity', result: 'black_hole', note: 'Extreme core collapse curves spacetime into a black hole.' },
  { a: 'star', b: 'star', result: 'galaxy', note: 'Billions of stars orbit together inside a spiral galaxy.' },
  { a: 'earth', b: 'space', result: 'planet', note: 'A spherical world clearing its orbit around a star.' },
  { a: 'planet', b: 'stone', result: 'moon', note: 'Rocky impact debris coalesced into Earth’s Moon.' },
  { a: 'moon', b: 'ocean', result: 'tide', note: 'Lunar gravitational pull lifts rhythmic ocean tides.' },
  { a: 'moon', b: 'sun', result: 'eclipse', note: 'Lunar alignment casts its shadow during a solar eclipse.' },
  { a: 'ice', b: 'space', result: 'comet', note: 'Frozen outer-system body trailing a luminous dust tail.' },
  { a: 'stone', b: 'space', result: 'meteor', note: 'Space rock streaking ablaze through Earth’s atmosphere.' },
  { a: 'planet', b: 'water', result: 'exoplanet', note: 'An extrasolar world sitting in the habitable water zone.' },
  { a: 'sun', b: 'magnet', result: 'aurora', note: 'Solar particles spiral along geomagnetic poles to glow.' },

  // Tier 2 & 3: Physics & Engineering
  { a: 'fire', b: 'energy', result: 'light', note: 'Excited atoms emit electromagnetic visible light.' },
  { a: 'wind', b: 'cloud', result: 'electricity', note: 'Static ice-crystal collisions generate electric charge.' },
  { a: 'iron', b: 'electricity', result: 'magnet', note: 'Aligning iron atomic domains creates a permanent magnet.' },
  { a: 'copper', b: 'electricity', result: 'circuit', note: 'Conducting copper loops carry controlled electric current.' },
  { a: 'magnet', b: 'circuit', result: 'electromagnet', note: 'Current coiled around a core builds an electromagnet.' },
  { a: 'electromagnet', b: 'energy', result: 'motor', note: 'Magnetic force on current drives electric motor torque.' },
  { a: 'magnet', b: 'wind', result: 'generator', note: 'Spinning coils near magnets induces electric power.' },
  { a: 'silicon', b: 'circuit', result: 'microchip', note: 'Etching transistors onto silicon creates integrated circuits.' },
  { a: 'microchip', b: 'electricity', result: 'computer', note: 'Logic gates, memory, and CPU form a digital computer.' },
  { a: 'computer', b: 'motor', result: 'robot', note: 'Pairing processors with actuators builds autonomous robots.' },
  { a: 'air', b: 'stone', result: 'sound', note: 'Vibrating solids compress air into longitudinal sound waves.' },
  { a: 'sound', b: 'energy', result: 'ultrasound', note: 'Frequencies above 20 kHz enable medical ultrasound imaging.' },
  { a: 'glass', b: 'light', result: 'prism', note: 'Refraction through angled glass splits light wavelengths.' },
  { a: 'prism', b: 'light', result: 'rainbow', note: 'Dispersion fans white light into the ROYGBIV spectrum.' },
  { a: 'glass', b: 'sand', result: 'lens', note: 'Polished curved glass focuses parallel light rays.' },
  { a: 'lens', b: 'light', result: 'microscope', note: 'Dual lenses magnify tiny biological cells and organelles.' },
  { a: 'lens', b: 'space', result: 'telescope', note: 'Wide objective lenses collect starlight from deep space.' },
  { a: 'light', b: 'energy', result: 'laser', note: 'Amplified coherent photons emit a razor-sharp laser beam.' },
  { a: 'glass', b: 'laser', result: 'fiber_optic', note: 'Total internal reflection sends laser data down glass fibres.' },
  { a: 'electricity', b: 'space', result: 'radio_wave', note: 'Oscillating charges radiate long-wavelength radio waves.' },
  { a: 'radio_wave', b: 'steel', result: 'radar', note: 'Bouncing radio echoes off steel tracks distant aircraft.' },
  { a: 'light', b: 'electricity', result: 'xray', note: 'High-voltage electrons striking metal emit medical X-rays.' },
  { a: 'silicon', b: 'sun', result: 'solar_panel', note: 'Photovoltaic junctions harvest clean solar electricity.' },
  { a: 'generator', b: 'wind', result: 'turbine', note: 'Wind-driven rotor blades generate renewable electricity.' },
  { a: 'generator', b: 'river', result: 'hydro', note: 'Falling dam water spins hydroelectric turbines.' },
  { a: 'steam', b: 'iron', result: 'steam_engine', note: 'Expanding steam drives iron pistons into mechanical work.' },
  { a: 'air', b: 'mountain', result: 'pressure', note: 'Air column weight per area establishes atmospheric pressure.' },
  { a: 'earth', b: 'planet', result: 'gravity', note: 'Planetary mass curves space to pull objects inward.' },
  { a: 'stone', b: 'stone', result: 'friction', note: 'Microscopic surface roughness resists sliding motion.' },
  { a: 'gravity', b: 'stone', result: 'momentum', note: 'Accelerating mass acquires conserved p = mv momentum.' },
  { a: 'plasma', b: 'helium', result: 'fusion', note: 'Stellar-core temperatures fuse light nuclei releasing energy.' },
  { a: 'fusion', b: 'energy', result: 'radiation', note: 'Nuclear reactions emit ionising alpha, beta, and gamma rays.' },
  { a: 'light', b: 'microchip', result: 'quantum', note: 'Quantised photon packets E = hf trigger the photoelectric effect.' },
  { a: 'ice', b: 'copper', result: 'superconductor', note: 'Cryogenic cooling drops electrical resistance to zero.' },
  { a: 'superconductor', b: 'magnet', result: 'maglev', note: 'Magnetic levitation eliminates rail friction at high speeds.' },
  { a: 'fire', b: 'space', result: 'rocket', note: 'High-speed exhaust thrust accelerates rockets into orbit.' },
  { a: 'rocket', b: 'computer', result: 'satellite', note: 'Orbital payloads relay global communications and telemetry.' },
  { a: 'glass', b: 'heat', result: 'thermometer', note: 'Thermal liquid expansion measures exact temperature.' },
  { a: 'glass', b: 'pressure', result: 'barometer', note: 'Sealed pressure chambers detect weather shifts.' },
  { a: 'magnet', b: 'earth', result: 'compass', note: 'Freely pivoting magnets align with Earth’s magnetic north.' },
  { a: 'gravity', b: 'iron', result: 'pendulum', note: 'A swinging bob keeps precise simple harmonic time.' },

  // Tier 3 & 4: Life & Biology
  { a: 'carbon', b: 'ammonia', result: 'amino_acid', note: 'Carbon chains + amine groups form amino acid monomers.' },
  { a: 'co2', b: 'light', result: 'glucose', note: 'Light-driven carbon fixation builds C6H12O6 glucose.' },
  { a: 'glucose', b: 'glucose', result: 'starch', note: 'Condensation polymerises glucose into plant starch.' },
  { a: 'amino_acid', b: 'amino_acid', result: 'protein', note: 'Peptide bonds fold amino acids into functional proteins.' },
  { a: 'protein', b: 'catalyst', result: 'enzyme', note: 'Enzymes are biological protein catalysts with active sites.' },
  { a: 'carbon', b: 'methane', result: 'lipid', note: 'Long hydrophobic hydrocarbon chains form fats & lipids.' },
  { a: 'lipid', b: 'water', result: 'membrane', note: 'Phospholipids self-assemble into cell bilayers in water.' },
  { a: 'amino_acid', b: 'energy', result: 'dna', note: 'Nucleotide strands pair up into the genetic DNA double helix.' },
  { a: 'dna', b: 'enzyme', result: 'rna', note: 'RNA polymerase transcribes DNA genes into messenger RNA.' },
  { a: 'rna', b: 'protein', result: 'ribosome', note: 'Ribosomes translate mRNA sequences into new proteins.' },
  { a: 'membrane', b: 'dna', result: 'cell', note: 'Encapsulating genetic instructions forms a living cell.' },
  { a: 'cell', b: 'energy', result: 'mitochondria', note: 'Powerhouse organelles driving aerobic ATP synthesis.' },
  { a: 'mitochondria', b: 'glucose', result: 'atp', note: 'Oxidising glucose charges cellular ATP energy molecules.' },
  { a: 'cell', b: 'light', result: 'chloroplast', note: 'Green chlorophyll organelles absorb light for synthesis.' },
  { a: 'chloroplast', b: 'co2', result: 'photosynthesis', note: 'Captures sunlight to convert CO2 and water into sugar & O2.' },
  { a: 'glucose', b: 'oxygen', result: 'respiration', note: 'Aerobic respiration releases energy, water, and CO2.' },
  { a: 'cell', b: 'mud', result: 'bacteria', note: 'Hardy prokaryotic microbes thrive across every habitat.' },
  { a: 'cell', b: 'glucose', result: 'yeast', note: 'Single-celled yeast ferments sugar into ethanol and CO2.' },
  { a: 'yeast', b: 'glucose', result: 'ethanol', note: 'Anaerobic yeast fermentation produces ethanol alcohol.' },
  { a: 'ethanol', b: 'oxygen', result: 'ethanoic_acid', note: 'Microbial oxidation turns ethanol into tangy vinegar.' },
  { a: 'ethanol', b: 'ethanoic_acid', result: 'ester', note: 'Alcohol + carboxylic acid condenses into fragrant esters.' },
  { a: 'lipid', b: 'naoh', result: 'soap', note: 'Saponifying fats with strong alkali manufactures soap.' },
  { a: 'bacteria', b: 'yeast', result: 'antibiotic', note: 'Fungal compounds like penicillin inhibit bacterial growth.' },
  { a: 'dna', b: 'protein', result: 'virus', note: 'Genetic core wrapped in a protein capsid forms a virus.' },
  { a: 'virus', b: 'heat', result: 'vaccine', note: 'Inactivated antigens safely train adaptive immunity.' },
  { a: 'mud', b: 'bacteria', result: 'soil', note: 'Decomposer microbes enrich weathered sediment into soil.' },
  { a: 'cell', b: 'photosynthesis', result: 'plant', note: 'Multicellular photosynthetic cells build green plants.' },
  { a: 'plant', b: 'water', result: 'xylem', note: 'Hollow xylem tubes pull transpiration water upward.' },
  { a: 'plant', b: 'soil', result: 'tree', note: 'Deep roots and woody stems grow towering forest trees.' },
  { a: 'plant', b: 'sun', result: 'flower', note: 'Flowering blooms produce pollen and attract pollinators.' },
  { a: 'flower', b: 'wind', result: 'seed', note: 'Pollination and fertilisation develop dormant seeds.' },
  { a: 'flower', b: 'water', result: 'fruit', note: 'Ripened plant ovaries swell into nutrient-rich fruits.' },
  { a: 'plant', b: 'ocean', result: 'algae', note: 'Marine algae fuel aquatic ecosystems and global oxygen.' },
  { a: 'algae', b: 'limestone', result: 'coral', note: 'Symbiotic polyps build vibrant calcium carbonate reefs.' },
  { a: 'cell', b: 'cell', result: 'tissue', note: 'Specialised cells aggregate into organised living tissues.' },
  { a: 'iron', b: 'cell', result: 'blood', note: 'Iron-rich haemoglobin carries oxygen inside red blood cells.' },
  { a: 'tissue', b: 'blood', result: 'heart', note: 'Cardiac muscle tissue forms the circulatory heart pump.' },
  { a: 'tissue', b: 'air', result: 'lungs', note: 'Millions of thin-walled alveoli exchange O2 and CO2.' },
  { a: 'cell', b: 'electricity', result: 'neuron', note: 'Nerve cells propagate rapid bioelectrical impulses.' },
  { a: 'neuron', b: 'neuron', result: 'brain', note: 'Billions of interconnected neurons create cognition.' },
  { a: 'lens', b: 'neuron', result: 'eye', note: 'Natural focusing optics wired straight to the optic nerve.' },
  { a: 'heart', b: 'brain', result: 'animal', note: 'Coordinated organ systems sustain active multicellular animals.' },
  { a: 'animal', b: 'ocean', result: 'fish', note: 'Streamlined gill-breathing vertebrates populate the seas.' },
  { a: 'animal', b: 'air', result: 'bird', note: 'Aerodynamic feathered wings unlock powered avian flight.' },
  { a: 'plant', b: 'animal', result: 'ecosystem', note: 'Producers, consumers, and habitats form living ecosystems.' },
  { a: 'ecosystem', b: 'energy', result: 'food_web', note: 'Solar energy flows upward across interlocking food webs.' },
  { a: 'cell', b: 'dna', result: 'mitosis', note: 'Duplicating chromosomes divides one cell into two clones.' },
  { a: 'dna', b: 'ecosystem', result: 'evolution', note: 'Heritable variation + environmental selection drive evolution.' },
  { a: 'animal', b: 'stone', result: 'fossil', note: 'Rapid burial mineralises bones into ancient fossils.' },
  { a: 'dna', b: 'computer', result: 'biotech', note: 'Bioinformatics and CRISPR enable precision genetic engineering.' },
];

// Clean deduplicated lookup map keyed by sorted "idA|idB"
export const RECIPE_LOOKUP = new Map<string, AlchemyRecipe>();
export const CLEAN_ALCHEMY_RECIPES: AlchemyRecipe[] = [];

for (const r of ALCHEMY_RECIPES) {
  const key = [r.a, r.b].sort().join('|');
  if (!RECIPE_LOOKUP.has(key)) {
    RECIPE_LOOKUP.set(key, r);
    CLEAN_ALCHEMY_RECIPES.push(r);
  }
}

export function lookupAlchemyMix(idA: string, idB: string): AlchemyRecipe | null {
  const key = [idA, idB].sort().join('|');
  return RECIPE_LOOKUP.get(key) ?? null;
}

/**
 * Little Alchemy 2-style Smart Hint:
 * Finds an undiscovered recipe whose BOTH inputs are ALREADY unlocked!
 */
export function findSmartHint(discoveredSet: Set<string>): AlchemyRecipe | null {
  for (const r of CLEAN_ALCHEMY_RECIPES) {
    if (discoveredSet.has(r.a) && discoveredSet.has(r.b) && !discoveredSet.has(r.result)) {
      return r;
    }
  }
  return null;
}

/**
 * Checks whether an element has ZERO undiscovered recipes remaining (shows exhausted checkmark!).
 */
export function isElementExhausted(id: string, discoveredSet: Set<string>): boolean {
  for (const r of CLEAN_ALCHEMY_RECIPES) {
    if ((r.a === id || r.b === id) && !discoveredSet.has(r.result)) {
      return false;
    }
  }
  return true;
}
