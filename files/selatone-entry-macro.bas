Attribute VB_Name = "SelaToneEntry"
Option Explicit

Public Sub SaveTransaction()
    Dim kind As String, category As String, branch As String
    Dim amount As Variant, enteredDate As Variant
    Dim choices As Range, targetRow As Long, r As Long
    kind = Trim$(CStr(Entry.Range("C6").Value))
    category = Trim$(CStr(Entry.Range("C7").Value))
    amount = Entry.Range("C8").Value
    enteredDate = Entry.Range("C9").Value
    branch = Trim$(CStr(Entry.Range("C10").Value))

    If kind = CStr(Lists.Range("B1").Value) Then
        Set choices = Lists.Range("C1:C5")
    ElseIf kind = CStr(Lists.Range("B2").Value) Then
        Set choices = Lists.Range("D1:D5")
    Else
        MsgBox "Choose a transaction type.", vbExclamation
        Exit Sub
    End If
    If Len(category) = 0 Then
        MsgBox "Choose a category.", vbExclamation
        Exit Sub
    End If
    If IsError(Application.Match(category, choices, 0)) Then
        MsgBox "Choose a category for the selected type.", vbExclamation
        Exit Sub
    End If
    If Not IsNumeric(amount) Then
        MsgBox "Enter a valid positive amount.", vbExclamation
        Exit Sub
    End If
    If CDbl(amount) <= 0 Then
        MsgBox "Enter a valid positive amount.", vbExclamation
        Exit Sub
    End If
    If Len(CStr(enteredDate)) > 0 Then
        If Not IsDate(enteredDate) Then
            MsgBox "Enter a valid date or leave it blank.", vbExclamation
            Exit Sub
        End If
        If CDate(enteredDate) < DateSerial(2000, 1, 1) Or CDate(enteredDate) > DateSerial(2100, 12, 31) Then
            MsgBox "Date must be between 2000 and 2100.", vbExclamation
            Exit Sub
        End If
    End If
    If Len(branch) > 0 Then
        If IsError(Application.Match(branch, Lists.Range("A2:A6"), 0)) Then
            MsgBox "Choose a branch from the list or leave it blank.", vbExclamation
            Exit Sub
        End If
    End If
    For r = 6 To 1005
        If Application.WorksheetFunction.CountA(Transactions.Range("A" & r & ":G" & r)) = 0 Then
            targetRow = r
            Exit For
        End If
    Next r
    If targetRow = 0 Then
        MsgBox "The transaction list is full (1000 rows).", vbExclamation
        Exit Sub
    End If
    With Transactions
        .Cells(targetRow, 1).Value = kind
        .Cells(targetRow, 2).Value = category
        .Cells(targetRow, 3).Value = CDbl(amount)
        If Len(CStr(enteredDate)) > 0 Then .Cells(targetRow, 4).Value = CDate(enteredDate)
        .Cells(targetRow, 5).Value = branch
        .Cells(targetRow, 6).Value = Entry.Range("C11").Value
        .Cells(targetRow, 7).Value = Entry.Range("C12").Value
    End With
    For r = 6 To 12
        Entry.Range("C" & r & ":E" & r).ClearContents
    Next r
    Application.Calculate
    MsgBox "Transaction added. Save the workbook to keep your changes.", vbInformation
End Sub
