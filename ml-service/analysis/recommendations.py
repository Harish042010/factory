FAILURE_TYPE_NAMES = {
    0: "Normal",
    1: "Bearing Failure",
    2: "Motor Failure",
    3: "Overheating",
    4: "Lubrication Issue",
    5: "Mechanical Failure",
}

MAINTENANCE_MAP = {
    1: {
        "action": "Inspect and replace bearing assembly",
        "priority": "HIGH",
        "estimatedTime": "45 minutes",
        "requiredSkill": "Intermediate Technician",
        "parts": ["Bearing BR-2240-SK", "Grease seal"],
        "estimatedCost": "₹1,850",
        "safetyChecks": ["Lock out machine", "Verify zero energy state", "Wear PPE gloves"],
    },
    2: {
        "action": "Inspect motor windings and check insulation resistance",
        "priority": "HIGH",
        "estimatedTime": "60 minutes",
        "requiredSkill": "Senior Technician",
        "parts": ["Motor winding kit", "Insulation varnish"],
        "estimatedCost": "₹4,200",
        "safetyChecks": ["Disconnect power supply", "Lock out/tag out", "Verify capacitor discharge"],
    },
    3: {
        "action": "Inspect cooling system, clean vents, check coolant levels",
        "priority": "MEDIUM",
        "estimatedTime": "30 minutes",
        "requiredSkill": "Technician",
        "parts": ["Cooling fan AF-100", "Thermal paste"],
        "estimatedCost": "₹950",
        "safetyChecks": ["Allow machine to cool", "Wear heat-resistant gloves"],
    },
    4: {
        "action": "Lubricate all moving parts, replace lubricant filter",
        "priority": "MEDIUM",
        "estimatedTime": "20 minutes",
        "requiredSkill": "Operator",
        "parts": ["Industrial lubricant GL-5", "Oil filter OF-200"],
        "estimatedCost": "₹420",
        "safetyChecks": ["Ensure machine is stopped", "Check for oil leaks"],
    },
    5: {
        "action": "Full mechanical inspection, check shaft alignment and structural integrity",
        "priority": "CRITICAL",
        "estimatedTime": "120 minutes",
        "requiredSkill": "Senior Technician",
        "parts": ["Shaft alignment kit", "Bolt set", "Structural reinforcement plate"],
        "estimatedCost": "₹6,500",
        "safetyChecks": ["Full lockout/tagout", "Structural assessment", "Crane available for heavy parts"],
    },
}


def generate_recommendation(prediction_label: int, failure_prob: float, root_causes: list[dict]) -> dict:
    if prediction_label == 0:
        return {
            "action": "Continue normal monitoring. No maintenance required.",
            "priority": "LOW",
            "estimatedTime": "N/A",
            "requiredSkill": "N/A",
            "parts": [],
            "estimatedCost": "₹0",
            "safetyChecks": [],
        }

    base = MAINTENANCE_MAP.get(prediction_label, MAINTENANCE_MAP[5])

    if failure_prob > 80:
        priority = "CRITICAL"
    elif failure_prob > 60:
        priority = "HIGH"
    elif failure_prob > 30:
        priority = "MEDIUM"
    else:
        priority = "LOW"

    return {**base, "priority": priority}
