export const categoriesData = {
    equipment: {
        id: 'equipment',
        name: 'Equipment',
        icon: (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="2" y="3" width="20" height="14" rx="2" ry="2"/>
                <line x1="8" y1="21" x2="16" y2="21"/>
                <line x1="12" y1="17" x2="12" y2="21"/>
            </svg>
        ),
        subcategories: {
            vessels: {
                id: 'vessels',
                name: 'Vessels',
                images: {
                    tank1: {
                        id: 'tank1',
                        name: 'Tank',
                        elementCategory: 'Tank',
                        svg: 'M4 6h16v12H4z M6 4h12v2H6z M6 18h12v2H6z M2 8h2v8H2z M20 8h2v8h-2z'
                    },
                    drum1: {
                        id: 'drum1',
                        name: 'Process Drum',
                        elementCategory: 'Tank',
                        svg: 'M6 3h12v18H6z M4 5h16v2H4z M4 17h16v2H4z M8 7v10 M16 7v10'
                    },
                    container1: {
                        id: 'container1',
                        name: 'Pressure Vessel',
                        elementCategory: 'Tank',
                        svg: 'M8 2h8v20H8z M6 4h12v2H6z M6 18h12v2H6z M10 6v12 M14 6v12'
                    },
                    reactor1: {
                        id: 'reactor1',
                        name: 'Chemical Reactor',
                        elementCategory: 'Tank',
                        svg: 'M6 4h12v16H6z M4 6h16v2H4z M4 16h16v2H4z M9 8h6v8H9z M12 2v2 M12 20v2'
                    }
                }
            },
            heatExchangers: {
                id: 'heatExchangers',
                name: 'Heat Exchangers',
                images: {
                    shell1: {
                        id: 'shell1',
                        name: 'Shell & Tube',
                        elementCategory: 'HeatExchanger',
                        svg: 'M2 8h20v8H2z M4 6v12 M8 6v12 M12 6v12 M16 6v12 M20 6v12 M2 10h20 M2 14h20'
                    },
                    plate1: {
                        id: 'plate1',
                        name: 'Plate Heat Exchanger',
                        elementCategory: 'HeatExchanger',
                        svg: 'M4 4h16v16H4z M6 6h12v12H6z M8 8h8v8H8z M10 10h4v4h-4z'
                    },
                    coil1: {
                        id: 'coil1',
                        name: 'Coil Heat Exchanger',
                        elementCategory: 'HeatExchanger',
                        svg: 'M4 12c0-4 4-8 8-8s8 4 8 8-4 8-8 8-8-4-8-8z M8 12c0-2 2-4 4-4s4 2 4 4-2 4-4 4-4-2-4-4z'
                    }
                }
            },
            pumps: {
                id: 'pumps',
                name: 'Pumps',
                images: {
                    centrifugal1: {
                        id: 'centrifugal1',
                        name: 'Centrifugal Pump',
                        elementCategory: 'Pump',
                        svg: 'M12 4c4.4 0 8 3.6 8 8s-3.6 8-8 8-8-3.6-8-8 3.6-8 8-8z M8 12h8 M12 8v8 M2 12h4 M18 12h4'
                    },
                    positive1: {
                        id: 'positive1',
                        name: 'Positive Displacement Pump',
                        elementCategory: 'Pump',
                        svg: 'M4 8h16v8H4z M8 6v12 M16 6v12 M12 10v4 M6 10h12v4H6z'
                    },
                    diaphragm1: {
                        id: 'diaphragm1',
                        name: 'Diaphragm Pump',
                        elementCategory: 'Pump',
                        svg: 'M6 8h12v8H6z M9 6v12 M15 6v12 M12 10c2 0 2 4 0 4s-2-4 0-4z M4 12h4 M16 12h4'
                    },
                    gear1: {
                        id: 'gear1',
                        name: 'Gear Pump',
                        elementCategory: 'Pump',
                        svg: 'M4 8h16v8H4z M8 6v12 M16 6v12 M10 10h4v4h-4z M12 8v8'
                    }
                }
            },
            compressors: {
                id: 'compressors',
                name: 'Compressors & Blowers',
                images: {
                    centrifugal2: {
                        id: 'centrifugal2',
                        name: 'Centrifugal Compressor',
                        elementCategory: 'Compressor',
                        svg: 'M12 2c5.5 0 10 4.5 10 10s-4.5 10-10 10S2 17.5 2 12 6.5 2 12 2z M8 12h8 M12 8l4 4-4 4 M2 12h4 M18 12h4'
                    },
                    reciprocating1: {
                        id: 'reciprocating1',
                        name: 'Reciprocating Compressor',
                        elementCategory: 'Compressor',
                        svg: 'M4 8h16v8H4z M8 6v12 M16 6v12 M10 10h4v4h-4z M12 6v2 M12 16v2'
                    },
                    screw1: {
                        id: 'screw1',
                        name: 'Screw Compressor',
                        elementCategory: 'Compressor',
                        svg: 'M4 8h16v8H4z M6 6v12 M18 6v12 M8 10l8 4 M8 14l8-4'
                    }
                }
            },
            drivers: {
                id: 'drivers',
                name: 'Drivers',
                images: {
                    motor1: {
                        id: 'motor1',
                        name: 'Electric Motor',
                        elementCategory: 'Driver',
                        svg: 'M12 4c4.4 0 8 3.6 8 8s-3.6 8-8 8-8-3.6-8-8 3.6-8 8-8z M8 8l8 8 M16 8l-8 8 M12 2v2 M12 20v2'
                    },
                    turbine1: {
                        id: 'turbine1',
                        name: 'Steam Turbine',
                        elementCategory: 'Driver',
                        svg: 'M4 12h16 M8 8l4 4-4 4 M16 8l-4 4 4 4 M2 10v4 M22 10v4'
                    },
                    engine1: {
                        id: 'engine1',
                        name: 'Internal Combustion Engine',
                        elementCategory: 'Driver',
                        svg: 'M6 6h12v12H6z M8 4v2 M16 4v2 M8 18v2 M16 18v2 M9 9h6v6H9z'
                    }
                }
            },
            heaters: {
                id: 'heaters',
                name: 'Heaters',
                images: {
                    furnace1: {
                        id: 'furnace1',
                        name: 'Furnace',
                        elementCategory: 'Heater',
                        svg: 'M4 6h16v12H4z M6 8h12v8H6z M8 10h8v4H8z M12 4v2 M12 18v2'
                    },
                    boiler1: {
                        id: 'boiler1',
                        name: 'Boiler',
                        elementCategory: 'Heater',
                        svg: 'M6 4h12v16H6z M8 6h8v12H8z M10 8h4v8h-4z M4 12h2 M18 12h2'
                    }
                }
            }
        }
    },
    reservoir: {
        id: 'reservoir',
        name: 'Reservoir',
        icon: (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="2" y="8" width="20" height="8" rx="1" ry="1"/>
                <rect x="2" y="6" width="20" height="2" rx="1" ry="1"/>
                <rect x="2" y="16" width="20" height="2" rx="1" ry="1"/>
                <rect x="4" y="10" width="16" height="4" rx="1" ry="1"/>
            </svg>
        ),
        subcategories: {
            waterReservoirs: {
                id: 'waterReservoirs',
                name: 'Water Reservoirs',
                images: {
                    reservoir1: {
                        id: 'reservoir1',
                        name: 'Water Reservoir',
                        elementCategory: 'Reservoir',
                        svg: 'M2 8h20v8H2z M2 6h20v2H2z M2 16h20v2H2z M4 10h16v4H4z'
                    },
                    reservoir2: {
                        id: 'reservoir2',
                        name: 'Storage Reservoir',
                        elementCategory: 'Reservoir',
                        svg: 'M3 7h18v10H3z M3 5h18v2H3z M3 17h18v2H3z M5 9h14v6H5z'
                    },
                    reservoir3: {
                        id: 'reservoir3',
                        name: 'Supply Reservoir',
                        elementCategory: 'Reservoir',
                        svg: 'M1 9h22v6H1z M1 7h22v2H1z M1 15h22v2H1z M3 11h18v2H3z'
                    }
                }
            }
        }
    },
    piping: {
        id: 'piping',
        name: 'Piping',
        icon: (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 12h16"/>
                <path d="M4 8h16"/>
                <path d="M4 16h16"/>
                <circle cx="8" cy="12" r="2"/>
                <circle cx="16" cy="12" r="2"/>
            </svg>
        ),
        subcategories: {
            processPiping: {
                id: 'processPiping',
                name: 'Process Piping',
                images: {
                    straight1: {
                        id: 'straight1',
                        name: 'Straight Pipe',
                        elementCategory: 'Pipe',
                        svg: 'M2 10h20v4H2z M2 8h20v2H2z M2 16h20v2H2z'
                    },
                    elbow1: {
                        id: 'elbow1',
                        name: '90° Elbow Pipe',
                        elementCategory: 'Pipe',
                        svg: 'M2 10h8v4H2z M10 2v8h4V2z M8 8h4v4H8z'
                    },
                    tee1: {
                        id: 'tee1',
                        name: 'Tee Junction Pipe',
                        elementCategory: 'Pipe',
                        svg: 'M2 10h20v4H2z M10 2v8h4V2z M10 14v8h4v-8z'
                    }
                }
            },
            components: {
                id: 'components',
                name: 'Piping Components',
                images: {
                    flange1: {
                        id: 'flange1',
                        name: 'Flange',
                        elementCategory: 'Pipe',
                        svg: 'M8 8h8v8H8z M6 10h12v4H6z M4 11h2v2H4z M18 11h2v2h-2z'
                    },
                    reducer1: {
                        id: 'reducer1',
                        name: 'Reducer',
                        elementCategory: 'Pipe',
                        svg: 'M2 11h6v2H2z M8 9h8v6H8z M16 11h6v2h-6z'
                    }
                }
            },
            flowDirections: {
                id: 'flowDirections',
                name: 'Flow Directions',
                images: {
                    arrow1: {
                        id: 'arrow1',
                        name: 'Flow Arrow',
                        elementCategory: 'Pipe',
                        svg: 'M2 12h16 M14 8l4 4-4 4'
                    },
                    doubleArrow1: {
                        id: 'doubleArrow1',
                        name: 'Bidirectional Flow',
                        elementCategory: 'Pipe',
                        svg: 'M2 12h20 M6 8l-4 4 4 4 M18 8l4 4-4 4'
                    }
                }
            }
        }
    },
    instrumentation: {
        id: 'instrumentation',
        name: 'Instrumentation',
        icon: (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10"/>
                <polyline points="12,6 12,12 16,14"/>
                <circle cx="12" cy="12" r="2"/>
            </svg>
        ),
        subcategories: {
            junctions: {
                id: 'junctions',
                name: 'Junctions',
                images: {
                    junction1: {
                        id: 'junction1',
                        name: 'Junction',
                        elementCategory: 'Junction',
                        svg: 'M12 4c4.4 0 8 3.6 8 8s-3.6 8-8 8-8-3.6-8-8 3.6-8 8-8z M8 12h8 M12 8v8'
                    },
                    junction2: {
                        id: 'junction2',
                        name: 'T-Junction',
                        elementCategory: 'Junction',
                        svg: 'M12 4c4.4 0 8 3.6 8 8s-3.6 8-8 8-8-3.6-8-8 3.6-8 8-8z M2 12h8 M14 12h8 M12 2v8 M12 14v8'
                    },
                    junction3: {
                        id: 'junction3',
                        name: 'Cross Junction',
                        elementCategory: 'Junction',
                        svg: 'M12 4c4.4 0 8 3.6 8 8s-3.6 8-8 8-8-3.6-8-8 3.6-8 8-8z M2 12h20 M12 2v20'
                    }
                }
            },
            sensors: {
                id: 'sensors',
                name: 'Sensors',
                images: {
                    temperature1: {
                        id: 'temperature1',
                        name: 'Temperature Sensor',
                        elementCategory: 'Sensor',
                        svg: 'M12 2v20 M8 18h8v2H8z M10 4h4v12h-4z M11 6h2v8h-2z'
                    },
                    pressure1: {
                        id: 'pressure1',
                        name: 'Pressure Sensor',
                        elementCategory: 'Sensor',
                        svg: 'M12 4c4.4 0 8 3.6 8 8s-3.6 8-8 8-8-3.6-8-8 3.6-8 8-8z M12 8v8 M8 12h8'
                    },
                    flow1: {
                        id: 'flow1',
                        name: 'Flow Sensor',
                        elementCategory: 'Sensor',
                        svg: 'M2 10h20v4H2z M8 8v8 M16 8v8 M12 6v12'
                    },
                    level1: {
                        id: 'level1',
                        name: 'Level Sensor',
                        elementCategory: 'Sensor',
                        svg: 'M6 4h12v16H6z M8 6h8v12H8z M10 8h4v2h-4z M10 12h4v2h-4z'
                    }
                }
            },
            transmitters: {
                id: 'transmitters',
                name: 'Transmitters',
                images: {
                    transmitter1: {
                        id: 'transmitter1',
                        name: '4-20mA Transmitter',
                        elementCategory: 'Transmitter',
                        svg: 'M4 8h16v8H4z M8 6v12 M16 6v12 M10 10h4v4h-4z M6 12h2 M16 12h2'
                    },
                    wireless1: {
                        id: 'wireless1',
                        name: 'Wireless Transmitter',
                        elementCategory: 'Transmitter',
                        svg: 'M4 8h16v8H4z M8 6v12 M16 6v12 M10 10h4v4h-4z M12 4l2 2-2 2-2-2z'
                    }
                }
            },
            indicators: {
                id: 'indicators',
                name: 'Indicators',
                images: {
                    gauge1: {
                        id: 'gauge1',
                        name: 'Pressure Gauge',
                        elementCategory: 'Indicator',
                        svg: 'M12 4c4.4 0 8 3.6 8 8 0 2.2-0.9 4.2-2.3 5.7L12 12V4z M4 12c0-4.4 3.6-8 8-8'
                    },
                    display1: {
                        id: 'display1',
                        name: 'Digital Display',
                        elementCategory: 'Indicator',
                        svg: 'M4 6h16v12H4z M6 8h12v8H6z M8 10h8v4H8z'
                    }
                }
            }
        }
    },
    controlSystems: {
        id: 'controlSystems',
        name: 'Control Systems',
        icon: (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="2" y="6" width="20" height="12" rx="2"/>
                <circle cx="8" cy="12" r="2"/>
                <path d="M14 8h2v8h-2"/>
                <path d="M18 10h2v4h-2"/>
            </svg>
        ),
        subcategories: {
            valves: {
                id: 'valves',
                name: 'Control Valves',
                images: {
                    globe1: {
                        id: 'globe1',
                        name: 'Globe Valve',
                        elementCategory: 'Valve',
                        svg: 'M2 10h20v4H2z M10 6v12h4V6z M12 8v8 M8 12h8'
                    },
                    ball1: {
                        id: 'ball1',
                        name: 'Ball Valve',
                        elementCategory: 'Valve',
                        svg: 'M2 10h20v4H2z M12 6c3.3 0 6 2.7 6 6s-2.7 6-6 6-6-2.7-6-6 2.7-6 6-6z M12 9v6'
                    },
                    butterfly1: {
                        id: 'butterfly1',
                        name: 'Butterfly Valve',
                        elementCategory: 'Valve',
                        svg: 'M12 4c4.4 0 8 3.6 8 8s-3.6 8-8 8-8-3.6-8-8 3.6-8 8-8z M8 8l8 8 M2 12h4 M18 12h4'
                    },
                    gate1: {
                        id: 'gate1',
                        name: 'Gate Valve',
                        elementCategory: 'Valve',
                        svg: 'M2 10h20v4H2z M10 8v8h4V8z M12 6v2 M12 16v2'
                    },
                    check1: {
                        id: 'check1',
                        name: 'Check Valve',
                        elementCategory: 'Valve',
                        svg: 'M2 10h20v4H2z M8 8l4 4-4 4z M12 6v12'
                    }
                }
            },
            actuators: {
                id: 'actuators',
                name: 'Actuators',
                images: {
                    pneumatic1: {
                        id: 'pneumatic1',
                        name: 'Pneumatic Actuator',
                        elementCategory: 'Actuator',
                        svg: 'M8 4h8v8H8z M10 12v8h4v-8z M12 2v2 M6 8h2 M16 8h2'
                    },
                    electric1: {
                        id: 'electric1',
                        name: 'Electric Actuator',
                        elementCategory: 'Actuator',
                        svg: 'M8 6h8v6H8z M10 12v6h4v-6z M12 4v2 M9 8h6v2H9z M11 10h2v2h-2z'
                    },
                    hydraulic1: {
                        id: 'hydraulic1',
                        name: 'Hydraulic Actuator',
                        elementCategory: 'Actuator',
                        svg: 'M8 4h8v8H8z M10 12v8h4v-8z M12 2v2 M6 6h2v4H6z M16 6h2v4h-2z'
                    }
                }
            },
            controllers: {
                id: 'controllers',
                name: 'Controllers',
                images: {
                    pid1: {
                        id: 'pid1',
                        name: 'PID Controller',
                        elementCategory: 'Controller',
                        svg: 'M4 6h16v12H4z M6 8h12v8H6z M8 10h8v4H8z M10 12h4v2h-4z'
                    },
                    plc1: {
                        id: 'plc1',
                        name: 'PLC',
                        elementCategory: 'Controller',
                        svg: 'M4 6h16v12H4z M6 8h12v8H6z M8 10h8v4H8z M10 12h4v2h-4z M12 14h2v2h-2z'
                    },
                    dcs1: {
                        id: 'dcs1',
                        name: 'DCS',
                        elementCategory: 'Controller',
                        svg: 'M4 6h16v12H4z M6 8h12v8H6z M8 10h8v4H8z M10 12h4v2h-4z M11 14h2v2h-2z'
                    }
                }
            }
        }
    }
};
