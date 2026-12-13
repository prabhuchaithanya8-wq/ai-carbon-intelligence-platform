"""Rule-based carbon-reduction recommendation engine (no ML model required).

Inputs: current emissions, historical trend, hotspots, targets, consumption
patterns. Outputs: prioritized actions, each with rationale (explainability)
and expected impact.
"""

CATEGORY_TIPS = {
    "Electricity": (
        "Shift flexible loads off-peak and fix baseload waste",
        "Audit always-on devices, enable sleep settings, and move heavy usage (water heating, charging) to off-peak hours.",
        "Cutting electricity waste typically removes the single largest Scope 2 chunk.",
    ),
    "Fuel": (
        "Reduce fuel burn with maintenance and trip planning",
        "Service engines regularly, keep tyres inflated, combine trips and avoid idling.",
        "A tuned engine plus fewer cold starts can cut fuel CO2e by 10-15%.",
    ),
    "Transportation": (
        "Shift kilometres to lower-carbon modes",
        "Car-pool, use public transport or cycle for short trips; batch errands into one route.",
        "Each car km shifted to bus/cycle removes roughly 50-90% of that trip's CO2e.",
    ),
    "College Bus": (
        "Right-size bus occupancy and routes",
        "Fill seats before adding trips, trim empty legs, and track per-km fuel per bus.",
        "Fuller buses spread the same fuel over more passengers, lowering per-person CO2e.",
    ),
    "Water": (
        "Stop hidden water-energy waste",
        "Fix leaks fast, fit low-flow fixtures, and run pumps/washing at full loads.",
        "Leaks and half-loads silently inflate both water and energy footprints.",
    ),
    "Waste": (
        "Segregate and divert waste from landfill",
        "Separate wet/dry waste, compost organics, and recycle paper, plastic and metal.",
        "Diverted organics avoid methane, the most potent part of waste CO2e.",
    ),
    "Food": (
        "Trim high-carbon meals and food waste",
        "Plan portions, use leftovers, and favour plant-rich menus a few days a week.",
        "Less waste plus lower-carbon menus directly shrink Scope 3 food emissions.",
    ),
    "Flights": (
        "Fly less, fly smarter",
        "Prefer rail/video for short routes, book direct economy flights when flying.",
        "One avoided short-haul flight can dwarf weeks of other savings.",
    ),
}


def _rec(area, title, detail, rationale, impact, priority):
    return {
        "area": area,
        "title": title,
        "detail": detail,
        "rationale": rationale,
        "expected_impact": impact,
        "priority": priority,
    }


def generate(total, by_category, week_delta_pct, targets, top_building=None, activity_count=0):
    """Build prioritized recommendations. All inputs are plain numbers/dicts."""
    recs = []
    major, major_val = None, 0.0
    for k, v in (by_category or {}).items():
        if v > major_val:
            major, major_val = k, v
    major_share = (major_val / total * 100) if total > 0 and major else 0

    if activity_count < 3:
        recs.append(_rec(
            "data", "Log more activities to unlock sharper insights",
            "Add at least a week of electricity, travel, food, waste and water entries.",
            f"Only {activity_count} activities found, so trends and hotspots are still rough estimates.",
            "Better data makes every other recommendation more accurate.",
            "low",
        ))

    if major and major_share >= 40 and major in CATEGORY_TIPS:
        title, detail, impact = CATEGORY_TIPS[major]
        recs.append(_rec(
            major, title, detail,
            f"{major} contributes {major_val:.1f} kg ({major_share:.0f}% of {total:.1f} kg total), making it the dominant hotspot.",
            impact, "high",
        ))
    elif major and major in CATEGORY_TIPS:
        title, detail, impact = CATEGORY_TIPS[major]
        recs.append(_rec(
            major, title, detail,
            f"{major} is the largest source at {major_val:.1f} kg ({major_share:.0f}% of total).",
            impact, "medium",
        ))

    if week_delta_pct is not None and week_delta_pct > 10:
        recs.append(_rec(
            "trend", "Investigate this week's emission spike",
            "Compare this week's activities against last week and catch the changed habit or faulty equipment early.",
            f"Emissions rose {week_delta_pct:.0f}% versus the previous 7 days — a sudden jump usually has a specific cause.",
            "Catching spikes early prevents them from becoming the new normal.",
            "high",
        ))

    for t in (targets or [])[:2]:
        if t.get("status") == "overdue":
            recs.append(_rec(
                "target", f"Rescue overdue target: {t.get('title')}",
                "Either cut the gap with a focused weekly action or reset the target to a reachable value.",
                f"Target '{t.get('title')}' is past deadline at {t.get('progress_percentage', 0)}% with {t.get('remaining_emission', 0)} kg still to cut.",
                "A current, credible target keeps reduction effort on track.",
                "high",
            ))
        elif t.get("status") == "active" and (t.get("progress_percentage", 100) < 50):
            recs.append(_rec(
                "target", f"Accelerate target: {t.get('title')}",
                "Pick one weekly action aimed at the target's category or scope and log it consistently.",
                f"Target '{t.get('title')}' sits at {t.get('progress_percentage', 0)}% with {t.get('remaining_emission', 0)} kg remaining.",
                "Steady weekly actions compound into target completion.",
                "medium",
            ))

    if top_building:
        recs.append(_rec(
            "building", f"Audit {top_building} for efficiency wins",
            "Check lighting, HVAC schedules and idle equipment in the highest-emission building first.",
            f"{top_building} tops the building ranking, so efficiency work there pays back fastest.",
            "Building-level fixes scale across every occupant at once.",
            "medium",
        ))

    done = [t for t in (targets or []) if t.get("status") == "completed"]
    if done:
        recs.append(_rec(
            "target", "Lock in the win and set the next goal",
            f"Celebrate '{done[0].get('title')}', then create a follow-up target 10-15% lower.",
            "Completed targets prove the approach works — momentum matters more than perfection.",
            "Continuous targets drive year-on-year reductions.",
            "low",
        ))

    order = {"high": 0, "medium": 1, "low": 2}
    recs.sort(key=lambda r: order.get(r["priority"], 2))
    return recs[:6]
