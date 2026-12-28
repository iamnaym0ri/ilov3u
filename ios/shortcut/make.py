#!/usr/bin/env python3
"""Makes the ready-made shortcut "ilov3u on my wallpaper" (request 590), signed so that anybody can add it:

    TEAM=<Apple team id> python3 ios/shortcut/make.py <folder>

Get Current wallpaper -> "Our drawing on this lock screen" (App/WallpaperIntent.swift) -> only if that gave a picture: Set that
same wallpaper, Lock Screen only, without a preview, a crop or a blur. Signing sends the file to Apple; there's nothing
personal in it. One at a time: two signings at once mix up. iOS 27's own trigger isn't in it yet.
"""
import os, plistlib, subprocess, sys, uuid

NAME, APP = "ilov3u on my wallpaper", "love.ilov3u.app"
new = lambda: str(uuid.uuid4()).upper()


def out(action, name):
    return {"Value": {"OutputUUID": action, "Type": "ActionOutput", "OutputName": name}, "WFSerializationType": "WFTextTokenAttachment"}


def step(identifier, **more):
    # Every step has a UUID: without one, iOS asks for its permission at every run.
    return {"WFWorkflowActionIdentifier": identifier, "WFWorkflowActionParameters": {"UUID": new(), **more}}


def steps(team):
    now, ours, only = new(), new(), new()
    return [
        step("is.workflow.actions.posters.get", UUID=now, WFPosterType="Current"),
        step(f"{APP}.LockScreenDrawingIntent", UUID=ours, picture=out(now, "Wallpaper"),
             AppIntentDescriptor={"BundleIdentifier": APP, "Name": "ilov3u", "TeamIdentifier": team, "AppIntentIdentifier": "LockScreenDrawingIntent"}),
        # 100: "has any value".
        step("is.workflow.actions.conditional", GroupingIdentifier=only, WFControlFlowMode=0, WFCondition=100,
             WFInput={"Type": "Variable", "Variable": out(ours, "Our drawing on this lock screen")}),
        step("is.workflow.actions.wallpaper.set", WFInput=out(ours, "Our drawing on this lock screen"), WFSelectedPoster=out(now, "Wallpaper"),
             WFWallpaperLocation=["Lock Screen"], WFWallpaperShowPreview=False, WFWallpaperSmartCrop=False, WFWallpaperLegibilityBlur=False,
             WFWallpaperPerspectiveZoom=False),
        step("is.workflow.actions.conditional", GroupingIdentifier=only, WFControlFlowMode=2),
        # Without a last step that gives nothing, iOS asks whether the wallpaper may be handed out.
        step("is.workflow.actions.nothing"),
    ]


def workflow(team):
    return {
        "WFWorkflowMinimumClientVersion": 900, "WFWorkflowMinimumClientVersionString": "900", "WFWorkflowClientVersion": "4033.0.4.3",
        "WFWorkflowHasOutputFallback": False, "WFWorkflowIcon": {"WFWorkflowIconStartColor": 4251333119, "WFWorkflowIconGlyphNumber": 59692},
        "WFWorkflowImportQuestions": [], "WFWorkflowTypes": [], "WFQuickActionSurfaces": [], "WFWorkflowInputContentItemClasses": [],
        "WFWorkflowOutputContentItemClasses": [], "WFWorkflowHasShortcutInputVariables": False, "WFWorkflowActions": steps(team),
    }


if __name__ == "__main__":
    team = os.environ.get("TEAM", "")
    if len(sys.argv) != 2 or not team:
        sys.exit(__doc__)
    plain, signed = os.path.join(sys.argv[1], "plain.shortcut"), os.path.join(sys.argv[1], f"{NAME}.shortcut")
    with open(plain, "wb") as file:
        plistlib.dump(workflow(team), file, fmt=plistlib.FMT_BINARY)
    try:
        subprocess.run(["shortcuts", "sign", "--mode", "anyone", "-i", plain, "-o", signed], check=True, stderr=subprocess.DEVNULL)
    finally:
        os.remove(plain)
    print(signed)
