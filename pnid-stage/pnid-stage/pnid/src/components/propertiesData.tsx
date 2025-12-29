export const ELEMENT_PROPERTIES = {
    "Junction": {
        "input": [
            "*Junction ID",
            "X-Coordinate",
            "Y-Coordinate",
            "Description",
            "Tag",
            "*Elevation",
            "Base Demand",
            "Demand Pattern",
            "Demand Categories",
            "Emitter Coeff.",
            "Initial Quality",
            "Source Quality"
        ],
        "output": [
            "Actual Demand",
            "Total Head",
            "Pressure",
            "Quality"
        ]
    },
    "Reservoir": {
        "input": [
            "*Reservoir ID",
            "X-Coordinate",
            "Y-Coordinate",
            "Description",
            "Tag",
            "*Total Head",
            "Head Pattern",
            "Initial Quality",
            "Source Quality"
        ],
        "output": [
            "Net Inflow",
            "Elevation",
            "Pressure",
            "Quality"
        ]
    },
    "Tank": {
        "input": [
            "*Tank ID",
            "X-Coordinate",
            "Y-Coordinate",
            "Description",
            "Tag",
            "*Elevation",
            "*Initial Level",
            "*Minimum Level",
            "*Maximum Level",
            "*Diameter",
            "Minimum Volume",
            "Volume Curve",
            "Can Overflow",
            "Mixing Model",
            "Mixing Fraction",
            "Reaction Coeff.",
            "Initial Quality",
            "Source Quality"
        ],
        "output": [
            "Net Inflow",
            "Elevation",
            "Pressure",
            "Quality"
        ]
    },
    "Pipe": {
        "input": [
            "*Pipe ID",
            "*Start Node",
            "*End Node",
            "Description",
            "Tag",
            "*Length",
            "*Diameter",
            "*Roughness",
            "Loss Coeff.",
            "Initial Status",
            "Bulk Coeff.",
            "Wall Coeff."
        ],
        "output": [
            "Flow",
            "Velocity",
            "Unit Headloss",
            "Friction Factor",
            "Reaction Rate",
            "Quality",
            "Status"
        ]
    },
    "Pump": {
        "input": [
            "*Pump ID",
            "*Start Node",
            "*End Node",
            "Description",
            "Tag",
            "Pump Curve",
            "Power",
            "Speed",
            "Pattern",
            "Initial Status",
            "Effic. Curve",
            "Energy Price",
            "Price Pattern"
        ],
        "output": [
            "Flow",
            "Headloss",
            "Quality",
            "Status"
        ]
    },
    "Valve": {
        "input": [
            "*Valve ID",
            "*Start Node",
            "*End Node",
            "Description",
            "Tag",
            "*Diameter",
            "*Type",
            "*Setting",
            "Loss Coeff.",
            "Fixed Status"
        ],
        "output": [
            "Flow",
            "Velocity",
            "Headloss",
            "Quality",
            "Status"
        ]
    },
    "HeatExchanger": {
        "input": [
            "*Heat Exchanger ID",
            "Description",
            "Tag",
            "*Heat Transfer Area",
            "*Overall Heat Transfer Coefficient",
            "*Hot Side Inlet Temperature",
            "*Cold Side Inlet Temperature",
            "*Hot Side Flow Rate",
            "*Cold Side Flow Rate",
            "Pressure Drop Hot Side",
            "Pressure Drop Cold Side"
        ],
        "output": [
            "Hot Side Outlet Temperature",
            "Cold Side Outlet Temperature",
            "Heat Transfer Rate",
            "Effectiveness",
            "Hot Side Pressure",
            "Cold Side Pressure"
        ]
    },
    "Heater": {
        "input": [
            "*Heater ID",
            "Description",
            "Tag",
            "*Heat Duty",
            "*Fuel Type",
            "*Efficiency",
            "*Inlet Temperature",
            "*Outlet Temperature",
            "*Flow Rate",
            "Pressure"
        ],
        "output": [
            "Actual Outlet Temperature",
            "Fuel Consumption",
            "Heat Transfer Rate",
            "Thermal Efficiency",
            "Emissions"
        ]
    },
    "Compressor": {
        "input": [
            "*Compressor ID",
            "Description",
            "Tag",
            "*Suction Pressure",
            "*Discharge Pressure",
            "*Suction Temperature",
            "*Flow Rate",
            "*Efficiency",
            "Power",
            "Speed"
        ],
        "output": [
            "Discharge Temperature",
            "Actual Power",
            "Compression Ratio",
            "Volumetric Flow Rate",
            "Mass Flow Rate"
        ]
    },
    "Driver": {
        "input": [
            "*Driver ID",
            "Description",
            "Tag",
            "*Type",
            "*Rated Power",
            "Operating Power",
            "Speed",
            "Efficiency",
            "Voltage",
            "Current"
        ],
        "output": [
            "Actual Power",
            "Torque",
            "Power Factor",
            "Energy Consumption",
            "Operating Hours"
        ]
    },
    "Sensor": {
        "input": [
            "*Sensor ID",
            "Description",
            "Tag",
            "*Sensor Type",
            "*Measurement Range",
            "Accuracy",
            "Calibration Date",
            "Location"
        ],
        "output": [
            "Current Reading",
            "Status",
            "Alarm State",
            "Trend"
        ]
    },
    "Transmitter": {
        "input": [
            "*Transmitter ID",
            "Description",
            "Tag",
            "*Signal Type",
            "*Range",
            "*Output Signal",
            "Power Supply",
            "Calibration"
        ],
        "output": [
            "Current Output",
            "Status",
            "Signal Quality",
            "Diagnostics"
        ]
    },
    "Indicator": {
        "input": [
            "*Indicator ID",
            "Description",
            "Tag",
            "*Display Type",
            "Units",
            "*Scale Range",
            "Alarm Setpoints"
        ],
        "output": [
            "Display Value",
            "Alarm Status",
            "Visibility"
        ]
    },
    "Controller": {
        "input": [
            "*Controller ID",
            "Description",
            "Tag",
            "*Controller Type",
            "*Setpoint",
            "Process Variable",
            "Control Mode",
            "Tuning Parameters"
        ],
        "output": [
            "Control Output",
            "Error",
            "Control Action",
            "Status"
        ]
    },
    "Actuator": {
        "input": [
            "*Actuator ID",
            "Description",
            "Tag",
            "*Actuator Type",
            "*Control Signal",
            "Position Feedback",
            "Operating Pressure",
            "Stroke Time"
        ],
        "output": [
            "Current Position",
            "Status",
            "Force/Torque",
            "Operating State"
        ]
    },
    "Texte": {
        "input": [
            "*Text",
            "X-Coordinate",
            "Y-Coordinate",
            "Anchor Node",
            "Meter Type",
            "Meter ID",
            "Font"
        ],
        "output": []
    }
};

// Fonction pour obtenir les propriétés d'un élément selon son type
export const getElementProperties = (elementCategory: string) => {
    return ELEMENT_PROPERTIES[elementCategory as keyof typeof ELEMENT_PROPERTIES] || { input: [], output: [] };
};

// Fonction pour déterminer si une propriété est obligatoire (marquée avec *)
export const isRequiredProperty = (propertyName: string): boolean => {
    return propertyName.startsWith('*');
};

// Fonction pour nettoyer le nom d'une propriété (enlever le *)
export const cleanPropertyName = (propertyName: string): string => {
    return propertyName.replace('*', '');
};

// Fonction pour obtenir la valeur par défaut d'une propriété
export const getDefaultPropertyValue = (propertyName: string): string | number => {
    const cleanName = cleanPropertyName(propertyName);

    // Valeurs par défaut selon le type de propriété
    const defaults: { [key: string]: string | number } = {
        // Junction
        'Junction ID': '',
        'Description': '',
        'Tag': '',
        'Elevation': 0,
        'Base Demand': 0,
        'Demand Pattern': '',
        'Demand Categories': 1,
        'Emitter Coeff.': '',
        'Initial Quality': '',
        'Source Quality': '',
        'Source Pattern': '',
        'Source Type': 'CONCEN',

        // Reservoir
        'Reservoir ID': '',
        'Total Head': 0,
        'Head Pattern': '',

        // Tank
        'Tank ID': '',
        'Initial Level': 10,
        'Minimum Level': 0,
        'Maximum Level': 20,
        'Diameter': 50,
        'Minimum Volume': '',
        'Volume Curve': '',
        'Can Overflow': 'No',
        'Mixing Model': 'Mixed',
        'Mixing Fraction': '',
        'Reaction Coeff.': '',

        // Pipe
        'Pipe ID': '',
        'Start Node': '',
        'End Node': '',
        'Length': 1000,
        'Roughness': 100,
        'Loss Coeff.': 0,
        'Initial Status': 'Open',
        'Bulk Coeff.': '',
        'Wall Coeff.': '',

        // Pump
        'Pump ID': '',
        'Pump Curve': '',
        'Power': '',
        'Speed': '',
        'Pattern': '',
        'Effic. Curve': '',
        'Energy Price': '',
        'Price Pattern': '',

        // Valve
        'Valve ID': '',
        'Type': 'PRV',
        'Setting': 0,
        'Fixed Status': 'None',

        // Coordinates and dimensions
        'X-Coordinate': 0,
        'Y-Coordinate': 0,

        // Flow and pressure
        'Pressure': 0,
        'Flow': 0,
        'Flow Rate': 1000,
        'Suction Pressure': 1,
        'Discharge Pressure': 5,
        'Operating Pressure': 6,
        'Pressure Drop Hot Side': 0.5,
        'Pressure Drop Cold Side': 0.5,

        // Temperature
        'Temperature': 20,
        'Inlet Temperature': 20,
        'Outlet Temperature': 150,
        'Suction Temperature': 20,
        'Hot Side Inlet Temperature': 80,
        'Cold Side Inlet Temperature': 20,

        // Power and energy
        'Rated Power': 100,
        'Operating Power': 75,
        'Heat Duty': 1000,

        // Speed and control
        'Setpoint': 50,
        'Process Variable': 0,
        'Stroke Time': 10,

        // Efficiency and coefficients
        'Efficiency': 85,
        'Overall Heat Transfer Coefficient': 500,
        'Heat Transfer Area': 100,

        // Electrical
        'Voltage': 480,
        'Current': 150,

        // Measurement and control
        'Measurement Range': '0-100',
        'Scale Range': '0-100',
        'Range': '0-100',
        'Accuracy': '±0.1',

        // Default strings
        'Fuel Type': 'Natural Gas',
        'Sensor Type': 'Temperature',
        'Signal Type': '4-20mA',
        'Output Signal': '4-20mA',
        'Power Supply': '24VDC',
        'Display Type': 'Digital',
        'Controller Type': 'PID',
        'Actuator Type': 'Pneumatic',
        'Control Signal': '4-20mA',
        'Control Mode': 'Automatic',
        'Calibration': 'Linear',
        'Position Feedback': 'Yes',
        'Tuning Parameters': 'Kp=1, Ki=0.1, Kd=0.01'
    };

    return defaults[cleanName] || '';
};