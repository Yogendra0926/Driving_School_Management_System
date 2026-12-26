# Original classroom prompts for discussion, not government exam material.
groups = {
    "Traffic signs": """Stop sign|Come to a complete stop|Roll through
Give way sign|Yield to priority traffic|Accelerate
School sign|Watch for children|Assume the road is empty
Narrow bridge warning|Check clearance and oncoming traffic|Overtake on the bridge
Slippery road warning|Reduce speed smoothly|Brake sharply
Roadworks sign|Look for temporary directions|Ignore workers
Pedestrian crossing sign|Prepare to yield|Block the crossing
No entry sign|Find a permitted route|Follow another vehicle in
Sharp bend warning|Slow before the bend|Pass on the bend
Falling rocks warning|Watch for debris|Park below the slope""",
    "Traffic signals": """Steady red|Wait behind the line|Creep into the junction
Green but exit blocked|Wait for space|Block the intersection
Amber with room to stop safely|Stop smoothly|Race the light
Signal failure|Approach cautiously and check priority|Assume green
Officer directing traffic|Follow the officer|Ignore the officer
Green with people still crossing|Wait for them to clear|Drive between them
Flashing amber|Proceed cautiously if clear|Accelerate blindly
Turn arrow points left|Check the left path|Assume all paths are open
Signal hidden by a truck|Wait for clear visibility|Guess the signal
Emergency vehicle behind at red|Make room safely within rules|Enter crossing traffic""",
    "Road safety": """Before driving|Adjust mirrors and buckle up|Start moving immediately
Drowsy at the wheel|Stop somewhere safe and rest|Turn up music
Phone rings|Let it wait|Read the screen
Wet surface|Increase following distance|Tailgate
Child passenger|Use a suitable restraint|Share an adult belt
Riding a scooter|Fasten a suitable helmet|Hold a helmet
Tyre inspection|Check pressure and tread|Check colour only
After drinking alcohol|Arrange a sober ride|Rely on coffee
At night near oncoming traffic|Dip high beams|Dazzle approaching drivers
Loose luggage|Secure it|Leave it on the pedals""",
    "Traffic rules": """Changing lanes|Check mirrors and blind spot and signal|Move without checking
Solid no-crossing line|Stay on your side|Cross to pass
Near an ambulance on duty|Make way safely|Follow closely
Marked parking bay|Check restrictions|Ignore time limits
One-way road|Follow marked direction|Reverse down the block
Approaching a zebra crossing|Look for people crossing|Overtake a stopped bus
At a stop line|Stop before the line when required|Stop beyond it
Speed limit in rain|Choose a safe speed within limit|Always drive at the limit
Approaching a railway barrier closing|Stop clear|Race the barrier
At a junction before turning|Signal in advance|Signal after turning""",
    "Driving situations": """Reversing with blocked view|Stop and get help|Rely only on sound
Hill start|Control rollback with brake|Roll back freely
Passing a cyclist|Leave generous clearance|Squeeze past
Bus stopped ahead|Expect hidden pedestrians|Pass without slowing
Fog|Use low beams and slow down|Use high beams
Missed exit|Continue to a safe route|Reverse on the highway
Opening a parked car door|Check for cyclists|Swing it open
Deep water of unknown depth|Find a safe alternative|Charge through
Animal near road|Slow down predictably|Swerve into traffic
Tailgated|Increase space ahead|Brake to punish""",
}


def bank():
    import random

    rng = random.Random(27)
    for topic, lines in groups.items():
        for line in lines.splitlines():
            prompt, yes, no = line.split("|")
            a = rng.randrange(2)
            yield dict(
                topic=topic,
                question=prompt + " — which response is safer?",
                choices=[no, yes] if a else [yes, no],
                answer=a,
                explanation=yes + ". Avoid this risk: " + no.lower() + ".",
                active=True,
            )
