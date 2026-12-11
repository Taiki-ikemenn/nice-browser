; nice browser インストーラーの追加設定
; ショートカットの作成場所を選ぶページを、インストール先の選択の後に出します
!ifndef BUILD_UNINSTALLER
  !include nsDialogs.nsh
  !include LogicLib.nsh

  Var NbDeskCheck
  Var NbStartCheck
  Var NbDeskState
  Var NbStartState

  !macro customInit
    StrCpy $NbDeskState ${BST_CHECKED}
    StrCpy $NbStartState ${BST_CHECKED}
  !macroend

  !macro customPageAfterChangeDir
    Page custom nbOptionsCreate nbOptionsLeave

    Function nbOptionsCreate
      !insertmacro MUI_HEADER_TEXT "ショートカットの作成" "ショートカットを作る場所を選んでください。"
      nsDialogs::Create 1018
      Pop $0
      ${NSD_CreateLabel} 0 0 100% 24u "nice browser をすぐ開けるように、ショートカットを作る場所を選びます。"
      Pop $0
      ${NSD_CreateCheckbox} 0 34u 100% 12u "デスクトップにショートカットを作る"
      Pop $NbDeskCheck
      ${NSD_CreateCheckbox} 0 54u 100% 12u "スタートメニューにショートカットを作る"
      Pop $NbStartCheck
      ${If} $NbDeskState == ${BST_CHECKED}
        ${NSD_Check} $NbDeskCheck
      ${EndIf}
      ${If} $NbStartState == ${BST_CHECKED}
        ${NSD_Check} $NbStartCheck
      ${EndIf}
      nsDialogs::Show
    FunctionEnd

    Function nbOptionsLeave
      ${NSD_GetState} $NbDeskCheck $NbDeskState
      ${NSD_GetState} $NbStartCheck $NbStartState
    FunctionEnd
  !macroend

  !macro customInstall
    ${IfNot} ${Silent}
      ${If} $NbDeskState == ${BST_CHECKED}
        CreateShortCut "$DESKTOP\nice browser.lnk" "$INSTDIR\${APP_EXECUTABLE_FILENAME}" "" "$INSTDIR\${APP_EXECUTABLE_FILENAME}" 0
      ${EndIf}
      ${If} $NbStartState == ${BST_CHECKED}
        CreateShortCut "$SMPROGRAMS\nice browser.lnk" "$INSTDIR\${APP_EXECUTABLE_FILENAME}" "" "$INSTDIR\${APP_EXECUTABLE_FILENAME}" 0
      ${EndIf}
    ${EndIf}
  !macroend
!endif

!ifdef BUILD_UNINSTALLER
  !macro customUnInstall
    ${ifNot} ${isUpdated}
      Delete "$DESKTOP\nice browser.lnk"
      Delete "$SMPROGRAMS\nice browser.lnk"
    ${endIf}
  !macroend
!endif
